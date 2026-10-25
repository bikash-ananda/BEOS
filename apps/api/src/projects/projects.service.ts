import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProjectStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { SUPER_ADMIN_EMAIL } from '../auth/auth.constants';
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
          tasks: { select: { status: true } },
        },
      }),
      this.prisma.project.count({ where }),
    ]);
    const showMoney = this.canSeeFinance(user);
    const now = new Date();
    const items = rows.map(({ milestones, tasks, contractValue, ...row }) => ({
      ...row,
      manager:
        !user.roles.includes('Super Admin') &&
        row.manager?.email.toLowerCase() === SUPER_ADMIN_EMAIL
          ? null
          : row.manager,
      ...(showMoney ? { contractValue: contractValue.toNumber() } : {}),
      progressPercent: projectProgress(milestones, tasks),
      isLate:
        row.status === 'ACTIVE' &&
        row.plannedEnd !== null &&
        row.plannedEnd < now,
    }));
    return { items, total, page: query.page, limit: query.limit };
  }

  async portfolio(user: AuthenticatedUser, query: ProjectListQueryDto) {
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
    const rows = await this.prisma.project.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        plannedEnd: true,
        contractValue: true,
        manager: { select: personSelect },
        milestones: { select: { status: true, weight: true } },
        tasks: { select: { status: true, dueAt: true } },
        expenses: { select: { status: true, amount: true } },
      },
    });
    const now = new Date();
    const canSeeFinance = this.canSeeFinance(user);
    const projects = rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      status: row.status,
      plannedEnd: row.plannedEnd,
      manager:
        !user.roles.includes('Super Admin') &&
        row.manager.email.toLowerCase() === SUPER_ADMIN_EMAIL
          ? null
          : { id: row.manager.id, fullName: row.manager.fullName },
      progressPercent: projectProgress(
        row.milestones,
        row.tasks.map(({ status }) => ({ status })),
      ),
      overdueTasks: row.tasks.filter(
        (task) =>
          task.dueAt !== null &&
          task.dueAt < now &&
          task.status !== 'COMPLETED' &&
          task.status !== 'CANCELLED',
      ).length,
      isLate:
        row.status === 'ACTIVE' &&
        row.plannedEnd !== null &&
        row.plannedEnd < now,
      pendingCosts: row.expenses.filter(
        (expense) => expense.status === 'PENDING',
      ).length,
      approvedCosts: row.expenses.filter(
        (expense) => expense.status === 'APPROVED',
      ).length,
      ...(canSeeFinance
        ? {
            pendingCostAmount: row.expenses
              .filter((expense) => expense.status === 'PENDING')
              .reduce((total, expense) => total + expense.amount.toNumber(), 0),
            approvedCostAmount: row.expenses
              .filter((expense) => expense.status === 'APPROVED')
              .reduce((total, expense) => total + expense.amount.toNumber(), 0),
            contractValue: row.contractValue.toNumber(),
          }
        : {}),
    }));
    const summary = {
      totalProjects: projects.length,
      activeProjects: projects.filter((project) => project.status === 'ACTIVE')
        .length,
      onHoldProjects: projects.filter((project) => project.status === 'ON_HOLD')
        .length,
      completedProjects: projects.filter(
        (project) => project.status === 'COMPLETED',
      ).length,
      overdueProjects: projects.filter((project) => project.isLate).length,
      overdueTasks: projects.reduce(
        (total, project) => total + project.overdueTasks,
        0,
      ),
      pendingCosts: projects.reduce(
        (total, project) => total + project.pendingCosts,
        0,
      ),
      approvedCosts: projects.reduce(
        (total, project) => total + project.approvedCosts,
        0,
      ),
      ...(canSeeFinance
        ? {
            pendingCostAmount: projects.reduce(
              (total, project) => total + (project.pendingCostAmount ?? 0),
              0,
            ),
            approvedCostAmount: projects.reduce(
              (total, project) => total + (project.approvedCostAmount ?? 0),
              0,
            ),
          }
        : {}),
    };
    return { summary, projects, canSeeFinance };
  }

  async people(user: AuthenticatedUser, query: ListQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      isActive: true,
      email: { not: SUPER_ADMIN_EMAIL },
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
        tasks: { select: { status: true } },
        _count: { select: { tasks: true } },
      },
    });
    const { contractValue, members, tasks, ...rest } = project;
    const showMoney = this.canSeeFinance(user);
    const canSeeSuperAdmin = user.roles.includes('Super Admin');
    const hiddenManager =
      !canSeeSuperAdmin &&
      project.manager?.email.toLowerCase() === SUPER_ADMIN_EMAIL;
    const hiddenCreator =
      !canSeeSuperAdmin &&
      project.createdBy.email.toLowerCase() === SUPER_ADMIN_EMAIL;
    return {
      ...rest,
      ...(hiddenManager ? { managerId: null } : {}),
      ...(hiddenCreator ? { createdById: null } : {}),
      manager: hiddenManager ? null : project.manager,
      createdBy: hiddenCreator ? null : project.createdBy,
      ...(showMoney ? { contractValue: contractValue.toNumber() } : {}),
      members: members
        .filter(
          ({ user: member }) =>
            canSeeSuperAdmin ||
            member.email.toLowerCase() !== SUPER_ADMIN_EMAIL,
        )
        .map(({ hourlyCost, ...member }) => ({
          ...member,
          ...(showMoney ? { hourlyCost: hourlyCost?.toNumber() ?? null } : {}),
        })),
      progressPercent: projectProgress(project.milestones, tasks),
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
        where: {
          id: input.managerId,
          isActive: true,
          email: { not: SUPER_ADMIN_EMAIL },
        },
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

function projectProgress(
  milestones: { status: string; weight: number }[],
  tasks: { status: string }[],
): number {
  const liveMilestones = milestones.filter(
    (item) => item.status !== 'CANCELLED',
  );
  const weight = liveMilestones.reduce(
    (total, item) => total + Math.max(item.weight, 0),
    0,
  );
  const completedWeight = liveMilestones
    .filter((item) => item.status === 'COMPLETED')
    .reduce((total, item) => total + Math.max(item.weight, 0), 0);
  const liveTasks = tasks.filter((item) => item.status !== 'CANCELLED');
  const completedTasks = liveTasks.filter(
    (item) => item.status === 'COMPLETED',
  ).length;
  const milestonePercent = weight > 0 ? (completedWeight / weight) * 100 : null;
  const taskPercent =
    liveTasks.length > 0 ? (completedTasks / liveTasks.length) * 100 : null;
  if (milestonePercent !== null && taskPercent !== null) {
    return Math.round((milestonePercent + taskPercent) / 2);
  }
  return Math.round(milestonePercent ?? taskPercent ?? 0);
}
