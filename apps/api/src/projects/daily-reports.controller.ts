import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { CreateDailyReportDto, UpdateDailyReportDto } from './daily-report.dto';
import { DailyReportsService } from './daily-reports.service';

@Controller('projects/:projectId/daily-reports')
@RequirePermissions(PERMISSION_KEYS.projectsRead)
export class DailyReportsController {
  constructor(private readonly reports: DailyReportsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
  ) {
    return this.reports.list(user, projectId);
  }

  @Get(':reportId/history')
  history(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('reportId') reportId: string,
  ) {
    return this.reports.history(user, projectId, reportId);
  }

  @Post()
  @RequirePermissions(
    PERMISSION_KEYS.projectsRead,
    PERMISSION_KEYS.projectsWrite,
  )
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Body() input: CreateDailyReportDto,
    @Req() request: Request,
  ) {
    return this.reports.create(user, projectId, input, request.ip);
  }

  @Patch(':reportId')
  @RequirePermissions(
    PERMISSION_KEYS.projectsRead,
    PERMISSION_KEYS.projectsWrite,
  )
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('reportId') reportId: string,
    @Body() input: UpdateDailyReportDto,
    @Req() request: Request,
  ) {
    return this.reports.update(user, projectId, reportId, input, request.ip);
  }
}
