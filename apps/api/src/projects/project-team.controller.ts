import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import {
  AddMemberDto,
  CreateMilestoneDto,
  UpdateMilestoneDto,
} from './project.dto';
import { ProjectTeamService } from './project-team.service';

@Controller('projects/:projectId')
@RequirePermissions(PERMISSION_KEYS.projectsRead)
export class ProjectTeamController {
  constructor(private readonly team: ProjectTeamService) {}

  @Post('members')
  addMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Body() input: AddMemberDto,
    @Req() request: Request,
  ) {
    return this.team.addMember(user, projectId, input, request.ip);
  }

  @Delete('members/:memberId')
  removeMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('memberId') memberId: string,
    @Req() request: Request,
  ) {
    return this.team.removeMember(user, projectId, memberId, request.ip);
  }

  @Post('milestones')
  addMilestone(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Body() input: CreateMilestoneDto,
    @Req() request: Request,
  ) {
    return this.team.addMilestone(user, projectId, input, request.ip);
  }

  @Patch('milestones/:milestoneId')
  updateMilestone(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('milestoneId') milestoneId: string,
    @Body() input: UpdateMilestoneDto,
    @Req() request: Request,
  ) {
    return this.team.updateMilestone(
      user,
      projectId,
      milestoneId,
      input,
      request.ip,
    );
  }

  @Delete('milestones/:milestoneId')
  removeMilestone(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('milestoneId') milestoneId: string,
    @Req() request: Request,
  ) {
    return this.team.removeMilestone(user, projectId, milestoneId, request.ip);
  }
}
