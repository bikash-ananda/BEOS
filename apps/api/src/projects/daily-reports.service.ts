import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { SUPER_ADMIN_EMAIL } from '../auth/auth.constants';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from './projects.service';
import { CreateDailyReportDto, UpdateDailyReportDto } from './daily-report.dto';

type ProgressEvidence = {
  calculatedProgress: number;
  progressBasis: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  riskFlags: string[];
  analysisSummary: string;
};

@Injectable()
export class DailyReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedUser, projectId: string) {
    await this.projects.assertAccess(user, projectId);
    const [reports, milestones, tasks] = await Promise.all([
      this.prisma.projectDailyReport.findMany({
        where: { projectId },
        include: {
          createdBy: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: [{ reportDate: 'desc' }, { createdAt: 'desc' }],
      }),
      this.prisma.projectMilestone.findMany({
        where: { projectId },
        select: { status: true, weight: true, completedAt: true },
      }),
      this.prisma.workTask.findMany({
        where: { projectId },
        select: { status: true, completedAt: true },
      }),
    ]);
    const canSeeSuperAdmin = user.roles.includes('Super Admin');
    return reports.map((report) => {
      const evidence = calculateProgress(report.reportDate, milestones, tasks);
      const authorIsHidden =
        !canSeeSuperAdmin &&
        report.createdBy.email.toLowerCase() === SUPER_ADMIN_EMAIL;
      return {
        ...report,
        createdById: authorIsHidden ? null : report.createdById,
        createdBy: authorIsHidden
          ? null
          : { id: report.createdBy.id, fullName: report.createdBy.fullName },
        reportedProgress: report.progressPercent,
        ...analyzeReport(report, evidence.calculatedProgress, evidence.progressBasis),
      };
    });
  }

  async history(user: AuthenticatedUser, projectId: string, reportId: string) {
    await this.projects.assertAccess(user, projectId);
    const report = await this.prisma.projectDailyReport.findFirst({
      where: { id: reportId, projectId },
      select: { id: true },
    });
    if (!report) throw new NotFoundException('Daily update not found');
    const canSeeSuperAdmin = user.roles.includes('Super Admin');
    const events = await this.prisma.auditLog.findMany({
      where: {
        entityType: 'ProjectDailyReport',
        entityId: reportId,
        action: {
          in: ['project.daily_report_created', 'project.daily_report_updated'],
        },
      },
      include: { user: { select: { id: true, fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return {
      items: events.map((event) => ({
        id: event.id,
        action: event.action,
        createdAt: event.createdAt,
        actor:
          event.user &&
          (canSeeSuperAdmin ||
            event.user.email.toLowerCase() !== SUPER_ADMIN_EMAIL)
            ? { id: event.user.id, fullName: event.user.fullName }
            : null,
        revision:
          event.metadata &&
          typeof event.metadata === 'object' &&
          'revision' in event.metadata
            ? event.metadata.revision
            : null,
      })),
    };
  }

  async create(
    user: AuthenticatedUser,
    projectId: string,
    input: CreateDailyReportDto,
    ipAddress?: string,
  ) {
    const project = await this.projects.assertAccess(user, projectId);
    this.assertProjectManager(user, project.managerId);
    if (project.status === 'COMPLETED' || project.status === 'CANCELLED') {
      throw new BadRequestException(
        'Daily updates are closed for this project',
      );
    }
    const reportDate = parseReportDate(input.reportDate);
    try {
      const report = await this.prisma.$transaction(async (tx) => {
        const created = await tx.projectDailyReport.create({
          data: {
            projectId,
            reportDate,
            progressPercent: input.progressPercent,
            workCompleted: input.workCompleted.trim(),
            nextDayPlan: input.nextDayPlan.trim(),
            laborCount: input.laborCount,
            materialsUsed: clean(input.materialsUsed),
            blockers: clean(input.blockers),
            safetyNotes: clean(input.safetyNotes),
            weather: clean(input.weather),
            createdById: user.id,
          },
        });
        await this.audit.record(
          {
            action: 'project.daily_report_created',
            entityType: 'ProjectDailyReport',
            entityId: created.id,
            userId: user.id,
            ipAddress,
            metadata: {
              projectId,
              revision: { before: null, after: snapshot(created) },
            },
          },
          tx,
        );
        return created;
      });
      return (await this.list(user, projectId)).find(({ id }) => id === report.id);
    } catch (error) {
      if (isUniqueConflict(error)) {
        throw new ConflictException(
          'A daily update already exists for this project and date. Open it to make changes.',
        );
      }
      throw error;
    }
  }

  async update(
    user: AuthenticatedUser,
    projectId: string,
    reportId: string,
    input: UpdateDailyReportDto,
    ipAddress?: string,
  ) {
    const project = await this.projects.assertAccess(user, projectId);
    this.assertProjectManager(user, project.managerId);
    const existing = await this.prisma.projectDailyReport.findFirst({
      where: { id: reportId, projectId },
    });
    if (!existing) throw new NotFoundException('Daily update not found');
    if (project.status === 'COMPLETED' || project.status === 'CANCELLED') {
      throw new BadRequestException(
        'Daily updates are closed for this project',
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const report = await tx.projectDailyReport.update({
        where: { id: reportId },
        data: {
          progressPercent: input.progressPercent,
          workCompleted: input.workCompleted?.trim(),
          nextDayPlan: input.nextDayPlan?.trim(),
          laborCount: input.laborCount,
          materialsUsed:
            input.materialsUsed === undefined
              ? undefined
              : clean(input.materialsUsed),
          blockers:
            input.blockers === undefined ? undefined : clean(input.blockers),
          safetyNotes:
            input.safetyNotes === undefined
              ? undefined
              : clean(input.safetyNotes),
          weather:
            input.weather === undefined ? undefined : clean(input.weather),
        },
      });
      await this.audit.record(
        {
          action: 'project.daily_report_updated',
          entityType: 'ProjectDailyReport',
          entityId: report.id,
          userId: user.id,
          ipAddress,
          metadata: {
            projectId,
            fields: Object.keys(input),
            revision: { before: snapshot(existing), after: snapshot(report) },
          },
        },
        tx,
      );
      return report;
    });
    return (await this.list(user, projectId)).find(({ id }) => id === updated.id);
  }

  private assertProjectManager(user: AuthenticatedUser, managerId: string) {
    if (
      managerId !== user.id &&
      !user.permissions.includes('projects.manage')
    ) {
      throw new ForbiddenException(
        'Daily progress updates are reserved for the project manager',
      );
    }
  }
}

function calculateProgress(
  reportDate: Date,
  milestones: Array<{
    status: string;
    weight: number;
    completedAt: Date | null;
  }>,
  tasks: Array<{ status: string; completedAt: Date | null }>,
) {
  const asOf = new Date(reportDate);
  asOf.setUTCHours(23, 59, 59, 999);
  const activeMilestones = milestones.filter(
    (milestone) => milestone.status !== 'CANCELLED',
  );
  const milestoneWeight = activeMilestones.reduce(
    (total, milestone) => total + Math.max(milestone.weight, 0),
    0,
  );
  const completedWeight = activeMilestones
    .filter(
      (milestone) =>
        milestone.status === 'COMPLETED' &&
        milestone.completedAt !== null &&
        milestone.completedAt <= asOf,
    )
    .reduce((total, milestone) => total + Math.max(milestone.weight, 0), 0);
  const activeTasks = tasks.filter((task) => task.status !== 'CANCELLED');
  const completedTasks = activeTasks.filter(
    (task) =>
      task.status === 'COMPLETED' &&
      task.completedAt !== null &&
      task.completedAt <= asOf,
  ).length;
  const hasMilestones = milestoneWeight > 0;
  const hasTasks = activeTasks.length > 0;
  const milestonePercent = hasMilestones
    ? Math.round((completedWeight / milestoneWeight) * 100)
    : null;
  const taskPercent = hasTasks
    ? Math.round((completedTasks / activeTasks.length) * 100)
    : null;
  const calculatedProgress =
    milestonePercent !== null && taskPercent !== null
      ? Math.round((milestonePercent + taskPercent) / 2)
      : milestonePercent ?? taskPercent ?? 0;
  return {
    calculatedProgress,
    progressBasis:
      hasMilestones && hasTasks
        ? `weighted milestones and completed tasks (${activeMilestones.length} milestones, ${activeTasks.length} tasks)`
        : hasMilestones
          ? `weighted milestones (${activeMilestones.length})`
          : hasTasks
            ? `completed tasks (${activeTasks.length})`
            : 'no completed-task or milestone evidence yet',
  };
}

function analyzeReport(
  report: {
    progressPercent: number;
    blockers: string | null;
    safetyNotes: string | null;
    workCompleted: string;
  },
  calculatedProgress: number,
  progressBasis: string,
): ProgressEvidence {
  const flags: string[] = [];
  const safetyConcern =
    /\b(unsafe|injury|incident|hazard|accident|near miss|danger|risk)\b/i.test(
      report.safetyNotes ?? '',
    );
  if (report.blockers?.trim()) flags.push('BLOCKER_REPORTED');
  if (safetyConcern) flags.push('SAFETY_REVIEW');
  if (
    (calculatedProgress > 0 || report.progressPercent > 0) &&
    Math.abs(report.progressPercent - calculatedProgress) >= 30
  ) {
    flags.push('PROGRESS_REVIEW');
  }
  const riskLevel: ProgressEvidence['riskLevel'] = safetyConcern
    ? 'HIGH'
    : report.blockers?.trim()
      ? 'MEDIUM'
      : flags.includes('PROGRESS_REVIEW')
        ? 'MEDIUM'
        : 'LOW';
  const analysisSummary =
    riskLevel === 'HIGH'
      ? 'Safety language needs a manager review.'
      : flags.includes('BLOCKER_REPORTED')
        ? 'A blocker was reported; review its effect on the next shift.'
        : flags.includes('PROGRESS_REVIEW')
          ? 'Reported progress differs from task and milestone evidence; review before changing official project progress.'
          : 'No blocker or safety signal was detected in this report.';
  return {
    calculatedProgress,
    progressBasis,
    riskLevel,
    riskFlags: flags,
    analysisSummary,
  };
}

function snapshot(report: {
  reportDate: Date;
  progressPercent: number;
  workCompleted: string;
  nextDayPlan: string;
  laborCount: number | null;
  materialsUsed: string | null;
  blockers: string | null;
  safetyNotes: string | null;
  weather: string | null;
}) {
  return {
    reportDate: report.reportDate.toISOString().slice(0, 10),
    progressPercent: report.progressPercent,
    workCompleted: report.workCompleted,
    nextDayPlan: report.nextDayPlan,
    laborCount: report.laborCount,
    materialsUsed: report.materialsUsed,
    blockers: report.blockers,
    safetyNotes: report.safetyNotes,
    weather: report.weather,
  };
}

function parseReportDate(value: string) {
  const datePart = value.slice(0, 10);
  const date = new Date(`${datePart}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(datePart) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== datePart
  ) {
    throw new BadRequestException('Choose a valid report date');
  }
  return date;
}

function clean(value: string | null | undefined) {
  return value?.trim() || null;
}

function isUniqueConflict(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
