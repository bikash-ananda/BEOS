import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSION_KEYS } from '../rbac/permissions';
import {
  CreateEmployeeRecordDto,
  CreateLeaveRecordDto,
  LeaveDecisionDto,
  UpdateEmployeeRecordDto,
} from './people.dto';
import { PeopleService } from './people.service';

@Controller('people')
@RequirePermissions(PERMISSION_KEYS.hrRead)
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  @Get('employees') listEmployees(@CurrentUser() user: AuthenticatedUser) {
    return this.people.listEmployees(user);
  }
  @Post('employees')
  @RequirePermissions(PERMISSION_KEYS.hrRead, PERMISSION_KEYS.hrManage)
  createEmployee(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateEmployeeRecordDto,
    @Req() request: Request,
  ) {
    return this.people.createEmployee(user, input, request.ip);
  }
  @Patch('employees/:id')
  @RequirePermissions(PERMISSION_KEYS.hrRead, PERMISSION_KEYS.hrManage)
  updateEmployee(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateEmployeeRecordDto,
    @Req() request: Request,
  ) {
    return this.people.updateEmployee(user, id, input, request.ip);
  }
  @Get('leave') listLeave(@CurrentUser() user: AuthenticatedUser) {
    return this.people.listLeave(user);
  }
  @Post('leave')
  @RequirePermissions(PERMISSION_KEYS.hrRead, PERMISSION_KEYS.hrManage)
  createLeave(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateLeaveRecordDto,
    @Req() request: Request,
  ) {
    return this.people.createLeave(user, input, request.ip);
  }
  @Patch('leave/:id/decision')
  @RequirePermissions(PERMISSION_KEYS.hrRead, PERMISSION_KEYS.hrManage)
  decideLeave(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: LeaveDecisionDto,
    @Req() request: Request,
  ) {
    return this.people.decideLeave(user, id, input.status, request.ip);
  }
}
