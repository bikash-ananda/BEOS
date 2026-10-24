import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { ProjectFinanceController } from './project-finance.controller';
import { ProjectTeamController } from './project-team.controller';
import { ProjectFinanceService } from './project-finance.service';
import { ProjectTeamService } from './project-team.service';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { DailyReportsController } from './daily-reports.controller';
import { DailyReportsService } from './daily-reports.service';

@Module({
  imports: [AuditModule],
  controllers: [
    ProjectsController,
    ProjectTeamController,
    ProjectFinanceController,
    DailyReportsController,
  ],
  providers: [
    ProjectsService,
    ProjectTeamService,
    ProjectFinanceService,
    DailyReportsService,
  ],
  exports: [ProjectsService],
})
export class ProjectsModule {}
