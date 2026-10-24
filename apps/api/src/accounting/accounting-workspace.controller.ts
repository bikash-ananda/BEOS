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
import { PERMISSION_KEYS } from '../rbac/permissions';
import { AccountingWorkspaceService } from './accounting-workspace.service';
import {
  CreateAccountRecordDto,
  CreateExpenseRecordDto,
  CreateInvoiceRecordDto,
  CreateJournalEntryDto,
  CreatePaymentRecordDto,
  ExpenseDecisionDto,
  InvoiceStatusDto,
} from './accounting.dto';

@Controller('accounting')
@RequirePermissions(PERMISSION_KEYS.accountingRead)
export class AccountingWorkspaceController {
  constructor(private readonly accounting: AccountingWorkspaceService) {}

  @Get('branches') branches(@CurrentUser() user: AuthenticatedUser) {
    return this.accounting.branches(user);
  }
  @Get('overview') overview(
    @CurrentUser() user: AuthenticatedUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.accounting.overview(user, branchId);
  }
  @Get('accounts') accounts(
    @CurrentUser() user: AuthenticatedUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.accounting.listAccounts(user, branchId);
  }
  @Get('journal-entries') journals(
    @CurrentUser() user: AuthenticatedUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.accounting.listJournalEntries(user, branchId);
  }
  @Post('journal-entries')
  @RequirePermissions(
    PERMISSION_KEYS.accountingRead,
    PERMISSION_KEYS.accountingWrite,
  )
  createJournal(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateJournalEntryDto,
    @Req() request: Request,
  ) {
    return this.accounting.createJournalEntry(user, input, request.ip);
  }
  @Post('accounts')
  @RequirePermissions(
    PERMISSION_KEYS.accountingRead,
    PERMISSION_KEYS.accountingWrite,
  )
  createAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateAccountRecordDto,
    @Req() request: Request,
  ) {
    return this.accounting.createAccount(user, input, request.ip);
  }
  @Get('accounts/:id/ledger') ledger(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query('branchId') branchId?: string,
  ) {
    return this.accounting.ledger(user, id, branchId);
  }
  @Get('invoices') invoices(
    @CurrentUser() user: AuthenticatedUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.accounting.listInvoices(user, branchId);
  }
  @Post('invoices')
  @RequirePermissions(
    PERMISSION_KEYS.accountingRead,
    PERMISSION_KEYS.accountingWrite,
  )
  createInvoice(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateInvoiceRecordDto,
    @Req() request: Request,
  ) {
    return this.accounting.createInvoice(user, input, request.ip);
  }
  @Patch('invoices/:id/status')
  @RequirePermissions(
    PERMISSION_KEYS.accountingRead,
    PERMISSION_KEYS.accountingWrite,
  )
  updateInvoice(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: InvoiceStatusDto,
    @Req() request: Request,
  ) {
    return this.accounting.updateInvoiceStatus(
      user,
      id,
      input.status,
      request.ip,
    );
  }
  @Get('expenses') expenses(
    @CurrentUser() user: AuthenticatedUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.accounting.listExpenses(user, branchId);
  }
  @Post('expenses')
  @RequirePermissions(
    PERMISSION_KEYS.accountingRead,
    PERMISSION_KEYS.accountingWrite,
  )
  createExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateExpenseRecordDto,
    @Req() request: Request,
  ) {
    return this.accounting.createExpense(user, input, request.ip);
  }
  @Patch('expenses/:id/decision')
  @RequirePermissions(
    PERMISSION_KEYS.accountingRead,
    PERMISSION_KEYS.accountingApprove,
  )
  decideExpense(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: ExpenseDecisionDto,
    @Req() request: Request,
  ) {
    return this.accounting.decideExpense(user, id, input.status, request.ip);
  }
  @Get('payments') payments(
    @CurrentUser() user: AuthenticatedUser,
    @Query('branchId') branchId?: string,
  ) {
    return this.accounting.listPayments(user, branchId);
  }
  @Post('payments')
  @RequirePermissions(
    PERMISSION_KEYS.accountingRead,
    PERMISSION_KEYS.accountingWrite,
  )
  createPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreatePaymentRecordDto,
    @Req() request: Request,
  ) {
    return this.accounting.createPayment(user, input, request.ip);
  }
}
