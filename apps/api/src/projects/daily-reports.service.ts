import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProjectsService } from './projects.service';
import { CreateDailyReportDto, UpdateDailyReportDto } from './daily-report.dto';

@Injectable()
export class DailyReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projects: ProjectsService,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedUser, projectId: string) {
    await this.projects.assertAccess(user, projectId);
    return this.prisma.projectDailyReport.findMany({
      where: { projectId },
      include: { createdBy: { select: { id: true, fullName: true } } },
      orderBy: [{ reportDate: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(
    user: AuthenticatedUser,
    projectId: string,
    input: CreateDailyReportDto,
    ipAddress?: string,
  ) {
    const project = await this.projects.assertAccess(user, projectId);
    if (project.status === 'COMPLETED' || project.status === 'CANCELLED') {
      throw new BadRequestException(
        'Daily updates are closed for this project',
      );
    }
    const reportDate = parseReportDate(input.reportDate);
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const report = await tx.projectDailyReport.create({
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
          include: { createdBy: { select: { id: true, fullName: true } } },
        });
        await this.audit.record(
          {
            action: 'project.daily_report_created',
            entityType: 'ProjectDailyReport',
            entityId: report.id,
            userId: user.id,
            ipAddress,
            metadata: {
              projectId,
              reportDate: input.reportDate,
              progressPercent: input.progressPercent,
            },
          },
          tx,
        );
        return report;
      });
      return created;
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
    const existing = await this.prisma.projectDailyReport.findFirst({
      where: { id: reportId, projectId },
    });
    if (!existing) throw new NotFoundException('Daily update not found');
    if (
      existing.createdById !== user.id &&
      !user.permissions.includes('projects.manage')
    ) {
      throw new ForbiddenException(
        'Only the report author or a project manager can edit this update',
      );
    }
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
        include: { createdBy: { select: { id: true, fullName: true } } },
      });
      await this.audit.record(
        {
          action: 'project.daily_report_updated',
          entityType: 'ProjectDailyReport',
          entityId: report.id,
          userId: user.id,
          ipAddress,
          metadata: { projectId, fields: Object.keys(input) },
        },
        tx,
      );
      return report;
    });
    return updated;
  }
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

