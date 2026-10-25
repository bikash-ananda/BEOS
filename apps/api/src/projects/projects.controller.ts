import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { PERMISSION_KEYS } from '../rbac/permissions';
import {
  CreateProjectDto,
  ProjectListQueryDto,
  ProjectStatusDto,
  UpdateProjectDto,
} from './project.dto';
import { ProjectsService } from './projects.service';

@Controller('projects')
@RequirePermissions(PERMISSION_KEYS.projectsRead)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get('portfolio')
  portfolio(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ProjectListQueryDto,
  ) {
    return this.projects.portfolio(user, query);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ProjectListQueryDto,
  ) {
    return this.projects.list(user, query);
  }

  @Get('people')
  people(@CurrentUser() user: AuthenticatedUser, @Query() query: ListQueryDto) {
    return this.projects.people(user, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.projects.get(user, id);
  }

  @Post()
  @RequirePermissions(
    PERMISSION_KEYS.projectsRead,
    PERMISSION_KEYS.projectsWrite,
  )
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateProjectDto,
    @Req() request: Request,
  ) {
    return this.projects.create(user, input, request.ip);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateProjectDto,
    @Req() request: Request,
  ) {
    return this.projects.update(user, id, input, request.ip);
  }

  @Patch(':id/status')
  changeStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: ProjectStatusDto,
    @Req() request: Request,
  ) {
    return this.projects.changeStatus(user, id, input.status, request.ip);
  }
}
