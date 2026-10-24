import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleInit,
} from '@nestjs/common';
import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { SUPER_ADMIN_EMAIL } from '../auth/auth.constants';
import { PrismaService } from '../prisma/prisma.service';
import { SYSTEM_PERMISSIONS, SYSTEM_ROLES } from './permissions';

export interface BootstrapAdminInput {
  email: string;
  fullName: string;
  password: string;
}

@Injectable()
export class IdentitySeedService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    await this.seedRbac();
  }

  async seedRbac(): Promise<void> {
    for (const permission of SYSTEM_PERMISSIONS) {
      await this.prisma.permission.upsert({
        where: { key: permission.key },
        create: permission,
        update: { description: permission.description },
      });
    }

    for (const definition of SYSTEM_ROLES) {
      const role = await this.prisma.role.upsert({
        where: { name: definition.name },
        create: { name: definition.name, description: definition.description },
        update: { description: definition.description },
      });
      const permissions = await this.prisma.permission.findMany({
        where: { key: { in: [...definition.permissions] } },
        select: { id: true },
      });

      await this.prisma.$transaction([
        this.prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
        this.prisma.rolePermission.createMany({
          data: permissions.map(({ id }) => ({
            roleId: role.id,
            permissionId: id,
          })),
        }),
      ]);
    }
  }

  async bootstrapAdmin(input: BootstrapAdminInput) {
    const email = input.email.trim().toLowerCase();
    if (email !== SUPER_ADMIN_EMAIL) {
      throw new BadRequestException(
        'The Super Admin role is reserved for the designated administrator account',
      );
    }
    await this.seedRbac();

    const role = await this.prisma.role.findUniqueOrThrow({
      where: { name: 'Super Admin' },
    });
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
    });
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('An account already exists for this email');
    }
    const user = await this.prisma.user.create({
      data: {
        email,
        fullName: input.fullName.trim(),
        passwordHash,
        roles: { create: { roleId: role.id } },
      },
      select: { id: true, email: true, fullName: true },
    });
    await this.prisma.auditLog.create({
      data: {
        action: 'identity.admin_bootstrapped',
        entityType: 'User',
        entityId: user.id,
        userId: user.id,
      },
    });

    return user;
  }

  async bootstrapDesignatedSuperAdmin(fullName = 'BEOS Super Administrator') {
    await this.seedRbac();

    const role = await this.prisma.role.findUniqueOrThrow({
      where: { name: 'Super Admin' },
    });
    const randomUnusablePassword = randomBytes(48).toString('base64url');
    const passwordHash = await argon2.hash(randomUnusablePassword, {
      type: argon2.argon2id,
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
    });

    return this.prisma.$transaction(async (transaction) => {
      const existing = await transaction.user.findUnique({
        where: { email: SUPER_ADMIN_EMAIL },
        select: {
          id: true,
          isActive: true,
          accountStatus: true,
          roles: { select: { roleId: true } },
        },
      });
      const user = await transaction.user.upsert({
        where: { email: SUPER_ADMIN_EMAIL },
        create: {
          email: SUPER_ADMIN_EMAIL,
          fullName,
          passwordHash,
          isActive: true,
          accountStatus: 'APPROVED',
        },
        update: { isActive: true, accountStatus: 'APPROVED' },
        select: { id: true, email: true, fullName: true },
      });
      await transaction.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        create: { userId: user.id, roleId: role.id },
        update: {},
      });

      const alreadyConfigured =
        existing?.isActive &&
        existing.accountStatus === 'APPROVED' &&
        existing.roles.some(({ roleId }) => roleId === role.id);
      if (!alreadyConfigured) {
        await transaction.auditLog.create({
          data: {
            action: 'identity.designated_super_admin_bootstrapped',
            entityType: 'User',
            entityId: user.id,
            userId: user.id,
          },
        });
      }

      return user;
    });
  }
}
