import {
  Body,
  Controller,
  Delete,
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
import { PERMISSION_KEYS } from '../rbac/permissions';
import {
  CreateBudgetLineDto,
  CreateExpenseDto,
  CreateExpenseAdjustmentDto,
  CreateRevenueDto,
  ExpenseDecisionDto,
  ExpenseListQueryDto,
  UpdateBudgetLineDto,
  UpdateExpenseDto,
  UpdateRevenueDto,
} from './project.dto';
import { ProjectFinanceService } from './project-finance.service';
import { ProjectsService } from './projects.service';

@Controller('projects/:projectId')
@RequirePermissions(
  PERMISSION_KEYS.projectsRead,
  PERMISSION_KEYS.projectsFinance,
)
export class ProjectFinanceController {
  constructor(
    private readonly finance: ProjectFinanceService,
    private readonly projects: ProjectsService,
  ) {}

  @Get('analytics')
  analytics(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
  ) {
    return this.projects.analytics(user, projectId);
  }

  @Get('budget')
  listBudget(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
  ) {
    return this.finance.listBudget(user, projectId);
  }

  @Post('budget')
  addBudgetLine(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Body() input: CreateBudgetLineDto,
    @Req() request: Request,
  ) {
    return this.finance.addBudgetLine(user, projectId, input, request.ip);
  }

  @Patch('budget/:lineId')
  updateBudgetLine(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('lineId') lineId: string,
    @Body() input: UpdateBudgetLineDto,
    @Req() request: Request,
  ) {
    return this.finance.updateBudgetLine(
      user,
      projectId,
      lineId,
      input,
      request.ip,
    );
  }

  @Delete('budget/:lineId')
  removeBudgetLine(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('lineId') lineId: string,
    @Req() request: Request,
  ) {
    return this.finance.removeBudgetLine(user, projectId, lineId, request.ip);
  }

  @Get('expenses')
  listExpenses(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Query() query: ExpenseListQueryDto,
  ) {
    return this.finance.listExpenses(user, projectId, query);
  }

  @Post('expenses')
  addExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Body() input: CreateExpenseDto,
    @Req() request: Request,
  ) {
    return this.finance.addExpense(user, projectId, input, request.ip);
  }

  @Patch('expenses/:expenseId')
  @RequirePermissions(PERMISSION_KEYS.projectsRead, PERMISSION_KEYS.projectsWrite)
  updateExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('expenseId') expenseId: string,
    @Body() input: UpdateExpenseDto,
    @Req() request: Request,
  ) {
    return this.finance.updateExpense(user, projectId, expenseId, input, request.ip);
  }

  @Post('expenses/:expenseId/adjustments')
  @RequirePermissions(
    PERMISSION_KEYS.projectsRead,
    PERMISSION_KEYS.projectsFinance,
    PERMISSION_KEYS.projectsApprove,
  )
  adjustExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('expenseId') expenseId: string,
    @Body() input: CreateExpenseAdjustmentDto,
    @Req() request: Request,
  ) {
    return this.finance.adjustApprovedExpense(user, projectId, expenseId, input, request.ip);
  }

  @Post('expenses/:expenseId/decision')
  @RequirePermissions(
    PERMISSION_KEYS.projectsRead,
    PERMISSION_KEYS.projectsFinance,
    PERMISSION_KEYS.projectsApprove,
  )
  decideExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('expenseId') expenseId: string,
    @Body() input: ExpenseDecisionDto,
    @Req() request: Request,
  ) {
    return this.finance.decideExpense(
      user,
      projectId,
      expenseId,
      input,
      request.ip,
    );
  }

  @Delete('expenses/:expenseId')
  removeExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('expenseId') expenseId: string,
    @Req() request: Request,
  ) {
    return this.finance.removeExpense(user, projectId, expenseId, request.ip);
  }

  @Get('revenue')
  listRevenue(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
  ) {
    return this.finance.listRevenue(user, projectId);
  }

  @Post('revenue')
  addRevenue(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Body() input: CreateRevenueDto,
    @Req() request: Request,
  ) {
    return this.finance.addRevenue(user, projectId, input, request.ip);
  }

  @Patch('revenue/:revenueId')
  updateRevenue(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('revenueId') revenueId: string,
    @Body() input: UpdateRevenueDto,
    @Req() request: Request,
  ) {
    return this.finance.updateRevenue(
      user,
      projectId,
      revenueId,
      input,
      request.ip,
    );
  }

  @Delete('revenue/:revenueId')
  removeRevenue(
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId') projectId: string,
    @Param('revenueId') revenueId: string,
    @Req() request: Request,
  ) {
    return this.finance.removeRevenue(user, projectId, revenueId, request.ip);
  }
}
