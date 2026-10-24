import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProjectStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { analyzeProject } from './project-analytics';
import {
  CreateProjectDto,
  ProjectListQueryDto,
  UpdateProjectDto,
} from './project.dto';
import { ListQueryDto } from '../common/dto/list-query.dto';

const TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  DRAFT: ['PLANNING', 'CANCELLED'],
  PLANNING: ['DRAFT', 'ACTIVE', 'ON_HOLD', 'CANCELLED'],
  ACTIVE: ['ON_HOLD', 'COMPLETED', 'CANCELLED'],
  ON_HOLD: ['ACTIVE', 'CANCELLED'],
  COMPLETED: ['ACTIVE'],
  CANCELLED: ['PLANNING'],
};

const personSelect = { id: true, fullName: true, email: true } as const;

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  canSeeAll(user: AuthenticatedUser): boolean {
    return user.permissions.includes('projects.manage');
  }

  canSeeFinance(user: AuthenticatedUser): boolean {
    return user.permissions.includes('projects.finance');
  }

  visibleWhere(user: AuthenticatedUser): Prisma.ProjectWhereInput {
    if (this.canSeeAll(user)) return {};
    return {
      OR: [
        { managerId: user.id },
        { createdById: user.id },
        { members: { some: { userId: user.id } } },
      ],
    };
  }

  /** Throws 404 when the project does not exist or the user may not see it. */
  async assertAccess(user: AuthenticatedUser, id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, AND: [this.visibleWhere(user)] },
      select: { id: true, managerId: true, status: true, code: true },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  /** Editing needs the project manager or projects.manage. */
  async assertEditor(user: AuthenticatedUser, id: string) {
    const project = await this.assertAccess(user, id);
    if (project.managerId !== user.id && !this.canSeeAll(user)) {
      throw new ForbiddenException(
        'Only the project manager can change this project',
      );
    }
    return project;
  }

  async list(user: AuthenticatedUser, query: ProjectListQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.ProjectWhereInput = {
      AND: [
        this.visibleWhere(user),
        { archivedAt: null },
        ...(query.status ? [{ status: query.status }] : []),
        ...(query.type ? [{ type: query.type }] : []),
        ...(query.managerId ? [{ managerId: query.managerId }] : []),
        ...(query.customerId ? [{ customerId: query.customerId }] : []),
        ...(search
          ? [
              {
                OR: [
                  { name: { contains: search, mode: 'insensitive' as const } },
                  { code: { contains: search, mode: 'insensitive' as const } },
                ],
              },
            ]
          : []),
      ],
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          status: true,
          priority: true,
          plannedStart: true,
          plannedEnd: true,
          contractValue: true,
          manager: { select: personSelect },
          customer: { select: { id: true, name: true } },
          milestones: { select: { status: true, weight: true } },
        },
      }),
      this.prisma.project.count({ where }),
    ]);
    const showMoney = this.canSeeFinance(user);
    const now = new Date();
    const items = rows.map(({ milestones, contractValue, ...row }) => ({
      ...row,
      ...(showMoney ? { contractValue: contractValue.toNumber() } : {}),
      progressPercent: milestoneProgress(milestones),
      isLate:
        row.status === 'ACTIVE' &&
        row.plannedEnd !== null &&
        row.plannedEnd < now,
    }));
    return { items, total, page: query.page, limit: query.limit };
  }

  async people(user: AuthenticatedUser, query: ListQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      isActive: true,
      ...(!user.permissions.includes('projects.manage') &&
        user.branch && { branchId: user.branch.id }),
      ...(search && {
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { fullName: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: {
          id: true,
          fullName: true,
          email: true,
          branch: { select: { id: true, name: true, code: true } },
          department: { select: { id: true, name: true, code: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  async get(user: AuthenticatedUser, id: string) {
    await this.assertAccess(user, id);
    const project = await this.prisma.project.findUniqueOrThrow({
      where: { id },
      include: {
        manager: { select: personSelect },
        createdBy: { select: personSelect },
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            city: true,
          },
        },
        branch: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true, code: true } },
        members: {
          include: { user: { select: personSelect } },
          orderBy: { joinedAt: 'asc' },
        },
        milestones: { orderBy: [{ sortOrder: 'asc' }, { dueDate: 'asc' }] },
        _count: { select: { tasks: true } },
      },
    });
    const { contractValue, members, ...rest } = project;
    const showMoney = this.canSeeFinance(user);
    return {
      ...rest,
      ...(showMoney ? { contractValue: contractValue.toNumber() } : {}),
      members: members.map(({ hourlyCost, ...member }) => ({
        ...member,
        ...(showMoney ? { hourlyCost: hourlyCost?.toNumber() ?? null } : {}),
      })),
      progressPercent: milestoneProgress(project.milestones),
    };
  }

  async create(user: AuthenticatedUser, input: CreateProjectDto, ip?: string) {
    this.assertDates(input.plannedStart, input.plannedEnd);
    this.assertSiteCoordinates(input.siteLatitude, input.siteLongitude);
    if (
      input.customerId !== undefined &&
      input.customerId !== null &&
      !user.permissions.includes('customers.read')
    ) {
      throw new ForbiddenException('Customer access requires customers.read');
    }
    await this.assertRefs(input);

    const project = await this.prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const counter = await tx.projectCounter.upsert({
        where: { year },
        create: { year, lastValue: 1 },
        update: { lastValue: { increment: 1 } },
      });
      const code = `PRJ-${year}-${String(counter.lastValue).padStart(4, '0')}`;
      const created = await tx.project.create({
        data: {
          code,
          name: input.name.trim(),
          type: input.type,
          priority: input.priority,
          description: input.description?.trim(),
          location: input.location?.trim(),
          siteLatitude: input.siteLatitude,
          siteLongitude: input.siteLongitude,
          customerId: input.customerId,
          clientContactName: input.clientContactName?.trim(),
          clientContactPhone: input.clientContactPhone?.trim(),
          clientContactEmail: input.clientContactEmail?.trim().toLowerCase(),
          managerId: input.managerId,
          branchId: input.branchId ?? user.branch?.id,
          departmentId: input.departmentId,
          plannedStart: toDate(input.plannedStart),
          plannedEnd: toDate(input.plannedEnd),
          contractValue: this.canSeeFinance(user)
            ? (input.contractValue ?? 0)
            : 0,
          createdById: user.id,
          members: { create: [{ userId: input.managerId, role: 'MANAGER' }] },
        },
      });
      await this.audit.record(
        {
          action: 'project.created',
          entityType: 'Project',
          entityId: created.id,
          userId: user.id,
          ipAddress: ip,
          metadata: { code, type: input.type },
        },
        tx,
      );
      return created;
    });
    return this.get(user, project.id);
  }

  async update(
    user: AuthenticatedUser,
    id: string,
    input: UpdateProjectDto,
    ip?: string,
  ) {
    const current = await this.assertEditor(user, id);
    if (
      input.customerId !== undefined &&
      !user.permissions.includes('customers.read')
    ) {
      throw new ForbiddenException('Customer access requires customers.read');
    }
    const existing = await this.prisma.project.findUniqueOrThrow({
      where: { id },
      select: {
        plannedStart: true,
        plannedEnd: true,
        siteLatitude: true,
        siteLongitude: true,
      },
    });
    this.assertDates(
      input.plannedStart ?? existing.plannedStart?.toISOString(),
      input.plannedEnd ?? existing.plannedEnd?.toISOString(),
    );
    this.assertSiteCoordinates(
      input.siteLatitude === undefined
        ? existing.siteLatitude
        : input.siteLatitude,
      input.siteLongitude === undefined
        ? existing.siteLongitude
        : input.siteLongitude,
    );
    await this.assertRefs(input);
    if (input.contractValue !== undefined && !this.canSeeFinance(user)) {
      throw new ForbiddenException('Contract value requires finance access');
    }

    const data: Prisma.ProjectUncheckedUpdateInput = {
      name: input.name?.trim(),
      type: input.type,
      priority: input.priority,
      description: input.description?.trim(),
      location: input.location?.trim(),
      siteLatitude: input.siteLatitude,
      siteLongitude: input.siteLongitude,
      customerId: input.customerId,
      clientContactName: input.clientContactName?.trim(),
      clientContactPhone: input.clientContactPhone?.trim(),
      clientContactEmail: input.clientContactEmail?.trim().toLowerCase(),
      managerId: input.managerId,
      branchId: input.branchId,
      departmentId: input.departmentId,
      plannedStart: toDate(input.plannedStart),
      plannedEnd: toDate(input.plannedEnd),
      contractValue: input.contractValue,
    };

    await this.prisma.$transaction(async (tx) => {
      await tx.project.update({ where: { id }, data });
      if (input.managerId && input.managerId !== current.managerId) {
        await tx.projectMember.upsert({
          where: {
            projectId_userId: { projectId: id, userId: input.managerId },
          },
          create: { projectId: id, userId: input.managerId, role: 'MANAGER' },
          update: { role: 'MANAGER' },
        });
        await tx.projectMember.updateMany({
          where: { projectId: id, userId: current.managerId },
          data: { role: 'MEMBER' },
        });
      }
      await this.audit.record(
        {
          action: 'project.updated',
          entityType: 'Project',
          entityId: id,
          userId: user.id,
          ipAddress: ip,
          metadata: { fields: Object.keys(input) },
        },
        tx,
      );
    });
    return this.get(user, id);
  }

  async changeStatus(
    user: AuthenticatedUser,
    id: string,
    status: ProjectStatus,
    ip?: string,
  ) {
    const current = await this.assertEditor(user, id);
    if (!TRANSITIONS[current.status].includes(status)) {
      throw new BadRequestException(
        `Cannot move a project from ${current.status} to ${status}`,
      );
    }
    const existing = await this.prisma.project.findUniqueOrThrow({
      where: { id },
      select: { actualStart: true },
    });
    const now = new Date();
    const data: Prisma.ProjectUncheckedUpdateInput = { status };
    if (status === 'ACTIVE') {
      data.actualStart = existing.actualStart ?? now;
      data.actualEnd = null;
    }
    if (status === 'COMPLETED') {
      data.actualStart = existing.actualStart ?? now;
      data.actualEnd = now;
    }
    if (status === 'CANCELLED') data.actualEnd = now;

    await this.prisma.$transaction(async (tx) => {
      await tx.project.update({ where: { id }, data });
      await this.audit.record(
        {
          action: 'project.status_changed',
          entityType: 'Project',
          entityId: id,
          userId: user.id,
          ipAddress: ip,
          metadata: { from: current.status, to: status },
        },
        tx,
      );
    });
    return this.get(user, id);
  }

  async analytics(user: AuthenticatedUser, id: string) {
    if (!this.canSeeFinance(user)) {
      throw new ForbiddenException('Project analytics requires finance access');
    }
    await this.assertAccess(user, id);
    const project = await this.prisma.project.findUniqueOrThrow({
      where: { id },
      include: {
        budgetLines: true,
        expenses: true,
        revenues: true,
        milestones: true,
        tasks: { select: { status: true, dueAt: true } },
      },
    });
    const result = analyzeProject({
      now: new Date(),
      status: project.status,
      plannedStart: project.plannedStart,
      plannedEnd: project.plannedEnd,
      actualStart: project.actualStart,
      actualEnd: project.actualEnd,
      contractValue: project.contractValue.toNumber(),
      budgetLines: project.budgetLines.map((b) => ({
        category: b.category,
        plannedAmount: b.plannedAmount.toNumber(),
      })),
      expenses: project.expenses.map((e) => ({
        category: e.category,
        amount: e.amount.toNumber(),
        status: e.status,
      })),
      revenues: project.revenues.map((r) => ({
        amount: r.amount.toNumber(),
        status: r.status,
      })),
      milestones: project.milestones.map((m) => ({
        status: m.status,
        weight: m.weight,
        dueDate: m.dueDate,
      })),
      tasks: project.tasks,
    });
    return {
      project: {
        id: project.id,
        code: project.code,
        name: project.name,
        status: project.status,
      },
      ...result,
    };
  }

  private assertDates(start?: string | null, end?: string | null) {
    if (start && end && new Date(end) < new Date(start)) {
      throw new BadRequestException('Planned end must not be before start');
    }
  }

  private assertSiteCoordinates(
    latitude?: number | null,
    longitude?: number | null,
  ) {
    if ((latitude == null) !== (longitude == null)) {
      throw new BadRequestException(
        'Enter both site coordinates or leave both empty',
      );
    }
  }

  private async assertRefs(input: {
    managerId?: string;
    customerId?: string;
    branchId?: string;
    departmentId?: string;
  }) {
    if (input.managerId) {
      const manager = await this.prisma.user.findFirst({
        where: { id: input.managerId, isActive: true },
        select: { id: true },
      });
      if (!manager) throw new BadRequestException('Project manager not found');
    }
    if (input.customerId) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: input.customerId },
        select: { id: true },
      });
      if (!customer) throw new BadRequestException('Customer not found');
    }
    if (input.branchId) {
      const branch = await this.prisma.branch.findUnique({
        where: { id: input.branchId },
        select: { id: true },
      });
      if (!branch) throw new BadRequestException('Branch not found');
    }
    if (input.departmentId) {
      const department = await this.prisma.department.findUnique({
        where: { id: input.departmentId },
        select: { id: true },
      });
      if (!department) throw new BadRequestException('Department not found');
    }
  }
}

function toDate(value?: string): Date | undefined {
  return value ? new Date(value) : undefined;
}

function milestoneProgress(
  milestones: { status: string; weight: number }[],
): number {
  const live = milestones.filter((m) => m.status !== 'CANCELLED');
  const total = live.reduce((s, m) => s + Math.max(m.weight, 0), 0);
  if (total === 0) return 0;
  const done = live
    .filter((m) => m.status === 'COMPLETED')
    .reduce((s, m) => s + Math.max(m.weight, 0), 0);
  return Math.round((done / total) * 10000) / 100;
}
