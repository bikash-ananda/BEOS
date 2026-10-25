import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AddMemberDto,
  CreateMilestoneDto,
  UpdateMilestoneDto,
} from './project.dto';
import { ProjectsService } from './projects.service';

const toDate = (value?: string): Date | undefined =>
  value ? new Date(value) : undefined;

@Injectable()
export class ProjectTeamService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly projects: ProjectsService,
  ) {}

  // ---------- Members ----------

  async addMember(
    user: AuthenticatedUser,
    projectId: string,
    input: AddMemberDto,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    if (input.hourlyCost !== undefined && !this.projects.canSeeFinance(user)) {
      throw new ForbiddenException('Hourly cost requires finance access');
    }
    const target = await this.prisma.user.findFirst({
      where: { id: input.userId, isActive: true },
      select: { id: true },
    });
    if (!target) throw new BadRequestException('User not found');
    await this.prisma.$transaction(async (tx) => {
      await tx.projectMember.upsert({
        where: { projectId_userId: { projectId, userId: input.userId } },
        create: {
          projectId,
          userId: input.userId,
          role: input.role ?? 'MEMBER',
          allocationPercent: input.allocationPercent,
          hourlyCost: input.hourlyCost,
        },
        update: {
          role: input.role,
          allocationPercent: input.allocationPercent,
          hourlyCost: input.hourlyCost,
        },
      });
      await this.audit.record(
        {
          action: 'project.member_added',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { memberId: input.userId, role: input.role ?? 'MEMBER' },
        },
        tx,
      );
    });
    return this.projects.get(user, projectId);
  }

  async removeMember(
    user: AuthenticatedUser,
    projectId: string,
    memberId: string,
    ip?: string,
  ) {
    const project = await this.projects.assertEditor(user, projectId);
    if (project.managerId === memberId) {
      throw new BadRequestException(
        'Assign a different project manager before removing this member',
      );
    }
    const removed = await this.prisma.projectMember.deleteMany({
      where: { projectId, userId: memberId },
    });
    if (removed.count === 0) throw new NotFoundException('Member not found');
    await this.audit.record({
      action: 'project.member_removed',
      entityType: 'Project',
      entityId: projectId,
      userId: user.id,
      ipAddress: ip,
      metadata: { memberId },
    });
    return this.projects.get(user, projectId);
  }

  // ---------- Milestones ----------

  async addMilestone(
    user: AuthenticatedUser,
    projectId: string,
    input: CreateMilestoneDto,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    const last = await this.prisma.projectMilestone.aggregate({
      where: { projectId },
      _max: { sortOrder: true },
    });
    const milestone = await this.prisma.$transaction(async (tx) => {
      const created = await tx.projectMilestone.create({
        data: {
          projectId,
          name: input.name.trim(),
          description: input.description?.trim(),
          dueDate: toDate(input.dueDate),
          weight: input.weight ?? 1,
          sortOrder: input.sortOrder ?? (last._max.sortOrder ?? 0) + 10,
        },
      });
      await this.audit.record(
        {
          action: 'project.milestone_added',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { milestoneId: created.id, name: created.name },
        },
        tx,
      );
      return created;
    });
    return milestone;
  }

  async updateMilestone(
    user: AuthenticatedUser,
    projectId: string,
    milestoneId: string,
    input: UpdateMilestoneDto,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    const existing = await this.prisma.projectMilestone.findFirst({
      where: { id: milestoneId, projectId },
    });
    if (!existing) throw new NotFoundException('Milestone not found');

    const status = input.status ?? existing.status;
    const completedAt =
      status === 'COMPLETED' ? (existing.completedAt ?? new Date()) : null;

    const milestone = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.projectMilestone.update({
        where: { id: milestoneId },
        data: {
          name: input.name?.trim(),
          description: input.description?.trim(),
          dueDate: toDate(input.dueDate),
          weight: input.weight,
          sortOrder: input.sortOrder,
          status,
          completedAt,
        },
      });
      await this.audit.record(
        {
          action: 'project.milestone_updated',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { milestoneId, from: existing.status, to: status },
        },
        tx,
      );
      return updated;
    });
    return milestone;
  }

  async removeMilestone(
    user: AuthenticatedUser,
    projectId: string,
    milestoneId: string,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    const removed = await this.prisma.projectMilestone.deleteMany({
      where: { id: milestoneId, projectId },
    });
    if (removed.count === 0) throw new NotFoundException('Milestone not found');
    await this.audit.record({
      action: 'project.milestone_removed',
      entityType: 'Project',
      entityId: projectId,
      userId: user.id,
      ipAddress: ip,
      metadata: { milestoneId },
    });
    return { deleted: true };
  }
}
