import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth-user';
import { PrismaService } from '../prisma/prisma.service';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { SUPER_ADMIN_EMAIL } from '../auth/auth.constants';
import { OtpEmailService } from '../auth/otp-email.service';
import { ApproveUserDto, UpdateUserDto } from './dto/administration.dto';

const privilegedRoles = ['Super Admin', 'Director'];

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly email: OtpEmailService,
  ) {}

  async list(query: ListQueryDto, viewer: AuthenticatedUser) {
    const search = query.search?.trim();
    const hideSuperAdmin = !viewer.permissions.includes('roles.manage');
    const where: Prisma.UserWhereInput = {
      ...(hideSuperAdmin && {
        NOT: { email: { equals: SUPER_ADMIN_EMAIL, mode: 'insensitive' } },
      }),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          accountStatus: true,
          lastLoginAt: true,
          createdAt: true,
          branch: { select: { id: true, name: true, code: true } },
          department: { select: { id: true, name: true, code: true } },
          roles: { include: { role: true } },
        },
        orderBy: { fullName: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    return {
      items: items.map((user) => ({
        ...user,
        roles: user.roles.map(({ role }) => role),
      })),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async update(
    id: string,
    input: UpdateUserDto,
    actor: AuthenticatedUser,
    ipAddress?: string,
  ) {
    const target = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });
    if (!target) throw new NotFoundException('User not found');
    if (target.accountStatus !== 'APPROVED') {
      throw new ForbiddenException(
        'Pending or rejected registrations must be handled through the approval workflow',
      );
    }
    const nextEmail = input.email?.trim().toLowerCase() ?? target.email;
    const targetIsSuperAdmin =
      target.email === SUPER_ADMIN_EMAIL ||
      target.roles.some(({ role }) => role.name === 'Super Admin');
    if (nextEmail === SUPER_ADMIN_EMAIL && target.email !== SUPER_ADMIN_EMAIL) {
      throw new ForbiddenException(
        'The designated Super Admin email cannot be assigned to another account',
      );
    }
    if (
      targetIsSuperAdmin &&
      (nextEmail !== SUPER_ADMIN_EMAIL ||
        input.isActive === false ||
        (input.roleIds &&
          !input.roleIds.some((roleId) =>
            target.roles.some(
              ({ role }) => role.id === roleId && role.name === 'Super Admin',
            ),
          )))
    ) {
      throw new ForbiddenException(
        'The designated Super Admin account cannot be demoted or disabled here',
      );
    }
    if (id === actor.id && input.isActive === false) {
      throw new BadRequestException('You cannot deactivate your own account');
    }
    const actorIsSuperAdmin = actor.roles.includes('Super Admin');
    const targetIsPrivileged = target.roles.some(({ role }) =>
      privilegedRoles.includes(role.name),
    );
    if (targetIsPrivileged && !actorIsSuperAdmin) {
      throw new ForbiddenException('Only a Super Admin can manage this user');
    }
    if (input.isActive === true && !target.isActive && !actorIsSuperAdmin) {
      throw new ForbiddenException('Only a Super Admin can approve an account');
    }

    const roleIds = input.roleIds
      ? await this.validateRoles(input.roleIds, actorIsSuperAdmin, nextEmail)
      : undefined;
    await this.validateOrganization(
      input.branchId === undefined ? target.branchId : input.branchId,
      input.departmentId === undefined
        ? target.departmentId
        : input.departmentId,
    );

    try {
      const updated = await this.prisma.$transaction(async (transaction) => {
        const user = await transaction.user.update({
          where: { id },
          data: {
            ...(input.fullName !== undefined && {
              fullName: input.fullName.trim(),
            }),
            ...(input.email !== undefined && { email: nextEmail }),
            ...(input.branchId !== undefined && { branchId: input.branchId }),
            ...(input.departmentId !== undefined && {
              departmentId: input.departmentId,
            }),
            ...(input.isActive !== undefined && { isActive: input.isActive }),
          },
          select: { id: true, email: true, fullName: true, isActive: true },
        });
        if (roleIds) {
          await transaction.userRole.deleteMany({ where: { userId: id } });
          await transaction.userRole.createMany({
            data: roleIds.map((roleId) => ({ userId: id, roleId })),
          });
        }
        if (input.isActive === false) {
          await transaction.authSession.updateMany({
            where: { userId: id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
          await transaction.passwordReset.updateMany({
            where: { userId: id, usedAt: null, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }
        await this.notifications.create(
          {
            userId: id,
            type: 'ACCOUNT',
            title: 'Account access updated',
            message: 'An administrator updated your BEOS access or assignment.',
            href: '/',
          },
          transaction,
        );
        await this.audit.record(
          {
            action: roleIds
              ? 'identity.user_roles_changed'
              : 'identity.user_updated',
            entityType: 'User',
            entityId: id,
            userId: actor.id,
            ipAddress,
            metadata: { fields: Object.keys(input) },
          },
          transaction,
        );
        return user;
      });
      return updated;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('An account already exists for this email');
      }
      throw error;
    }
  }

  async approve(
    id: string,
    input: ApproveUserDto,
    actor: AuthenticatedUser,
    ipAddress?: string,
  ) {
    if (!actor.roles.includes('Super Admin')) {
      throw new ForbiddenException('Only a Super Admin can approve an account');
    }
    if (id === actor.id) {
      throw new BadRequestException('You cannot approve your own account');
    }

    const target = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        accountStatus: true,
      },
    });
    if (!target) throw new NotFoundException('User not found');
    if (target.email === SUPER_ADMIN_EMAIL) {
      throw new BadRequestException(
        'Initialize the designated Super Admin through the secure bootstrap procedure',
      );
    }
    if (target.accountStatus !== 'PENDING') {
      throw new BadRequestException(
        'Only pending registrations can be approved',
      );
    }
    const roleIds = await this.validateRoles(input.roleIds, true, target.email);

    const user = await this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { id },
        data: {
          isActive: true,
          accountStatus: 'APPROVED',
          roles: { create: roleIds.map((roleId) => ({ roleId })) },
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          accountStatus: true,
        },
      });
      await this.notifications.create(
        {
          userId: id,
          type: 'ACCOUNT',
          title: 'BEOS account approved',
          message: 'A Super Admin approved your account access.',
          href: '/',
        },
        transaction,
      );
      await this.audit.record(
        {
          action: 'identity.user_approved',
          entityType: 'User',
          entityId: id,
          userId: actor.id,
          ipAddress,
          metadata: { roleIds },
        },
        transaction,
      );
      return user;
    });
    await this.email.sendRegistrationStatusNotice(user.email, true);
    return user;
  }

  async reject(id: string, actor: AuthenticatedUser, ipAddress?: string) {
    if (!actor.roles.includes('Super Admin')) {
      throw new ForbiddenException(
        'Only a Super Admin can reject a registration',
      );
    }
    if (id === actor.id) {
      throw new BadRequestException('You cannot reject your own account');
    }

    const target = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        accountStatus: true,
        roles: { select: { role: { select: { name: true } } } },
      },
    });
    if (!target) throw new NotFoundException('User not found');
    if (
      target.email === SUPER_ADMIN_EMAIL ||
      target.roles.some(({ role }) => role.name === 'Super Admin')
    ) {
      throw new BadRequestException(
        'The Super Admin account cannot be rejected',
      );
    }
    if (target.accountStatus !== 'PENDING') {
      throw new BadRequestException(
        'Only pending registrations can be rejected',
      );
    }

    const user = await this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { id },
        data: { isActive: false, accountStatus: 'REJECTED' },
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          accountStatus: true,
        },
      });
      await transaction.authSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await transaction.passwordReset.updateMany({
        where: { userId: id, usedAt: null, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await transaction.authOtp.deleteMany({
        where: { destination: target.email },
      });
      await this.notifications.create(
        {
          userId: id,
          type: 'ACCOUNT',
          title: 'BEOS registration update',
          message: 'Your account registration was not approved.',
          href: '/login',
        },
        transaction,
      );
      await this.audit.record(
        {
          action: 'identity.user_rejected',
          entityType: 'User',
          entityId: id,
          userId: actor.id,
          ipAddress,
        },
        transaction,
      );
      return user;
    });
    await this.email.sendRegistrationStatusNotice(user.email, false);
    return user;
  }

  async deleteAccount(
    id: string,
    actor: AuthenticatedUser,
    ipAddress?: string,
  ) {
    if (!actor.roles.includes('Super Admin')) {
      throw new ForbiddenException('Only a Super Admin can remove an account');
    }
    if (id === actor.id) {
      throw new BadRequestException('You cannot remove your own account');
    }

    const target = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: { include: { role: true } } },
    });
    if (!target) throw new NotFoundException('User not found');
    if (
      target.email === SUPER_ADMIN_EMAIL ||
      target.roles.some(({ role }) => role.name === 'Super Admin')
    ) {
      throw new BadRequestException(
        'The designated Super Admin account cannot be removed',
      );
    }

    return this.prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { id },
        data: { isActive: false },
        select: { id: true, email: true, fullName: true, isActive: true },
      });
      await transaction.authSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await transaction.passwordReset.updateMany({
        where: { userId: id, usedAt: null, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.audit.record(
        {
          action: 'identity.user_removed',
          entityType: 'User',
          entityId: id,
          userId: actor.id,
          ipAddress,
          metadata: { accessDisabled: true, historyRetained: true },
        },
        transaction,
      );
      return user;
    });
  }

  private async validateRoles(
    ids: string[],
    actorIsSuperAdmin: boolean,
    targetEmail: string,
  ) {
    const roleIds = [...new Set(ids)];
    const roles = await this.prisma.role.findMany({
      where: { id: { in: roleIds } },
      select: { id: true, name: true },
    });
    if (roles.length !== roleIds.length) {
      throw new BadRequestException('One or more roles do not exist');
    }
    if (
      !actorIsSuperAdmin &&
      roles.some(({ name }) => privilegedRoles.includes(name))
    ) {
      throw new ForbiddenException('Only a Super Admin can assign this role');
    }
    if (
      roles.some(({ name }) => name === 'Super Admin') &&
      targetEmail.trim().toLowerCase() !== SUPER_ADMIN_EMAIL
    ) {
      throw new ForbiddenException(
        'The Super Admin role is reserved for the designated administrator account',
      );
    }
    return roleIds;
  }

  private async validateOrganization(
    branchId: string | null,
    departmentId: string | null,
  ) {
    if (departmentId && !branchId) {
      throw new BadRequestException('A branch is required for a department');
    }
    if (branchId) {
      const branch = await this.prisma.branch.findFirst({
        where: { id: branchId, isActive: true },
      });
      if (!branch) throw new BadRequestException('Active branch not found');
    }
    if (departmentId) {
      const department = await this.prisma.department.findFirst({
        where: { id: departmentId, branchId: branchId!, isActive: true },
      });
      if (!department) {
        throw new BadRequestException('Active department not found in branch');
      }
    }
  }
}
