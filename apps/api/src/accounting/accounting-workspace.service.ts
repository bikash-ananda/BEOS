import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAccountRecordDto,
  CreateExpenseRecordDto,
  CreateInvoiceRecordDto,
  CreateJournalEntryDto,
  CreatePaymentRecordDto,
} from './accounting.dto';

@Injectable()
export class AccountingWorkspaceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async branches(user: AuthenticatedUser) {
    if (!user.permissions.includes('branches.manage')) {
      if (!user.branch)
        throw new ForbiddenException(
          'Assign an operating branch before using accounting',
        );
      return this.prisma.branch.findMany({
        where: { id: user.branch.id, isActive: true },
        select: { id: true, name: true, code: true },
      });
    }
    return this.prisma.branch.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: 'asc' },
    });
  }

  async overview(user: AuthenticatedUser, branchId?: string) {
    const branches = await this.resolveBranches(user, branchId);
    const branchIds = branches.map(({ id }) => id);
    const [invoices, expenses, accounts] = await Promise.all([
      this.prisma.invoice.findMany({
        where: { branchId: { in: branchIds } },
        select: { amount: true, amountPaid: true, status: true, dueDate: true },
      }),
      this.prisma.expense.findMany({
        where: { branchId: { in: branchIds } },
        select: { amount: true, status: true },
      }),
      this.prisma.account.findMany({
        where: { branchId: { in: branchIds }, isActive: true },
        select: { balance: true, type: true },
      }),
    ]);
    const today = new Date();
    const outstanding = invoices.filter(
      (invoice) => !['Paid', 'Cancelled'].includes(invoice.status),
    );
    return {
      branchIds,
      invoices: {
        total: invoices.length,
        invoiced: sum(invoices.map(({ amount }) => amount)),
        received: sum(invoices.map(({ amountPaid }) => amountPaid)),
        receivable: sum(
          outstanding.map(
            ({ amount, amountPaid }) => Number(amount) - Number(amountPaid),
          ),
        ),
        overdue: invoices.filter(
          (invoice) =>
            !['Paid', 'Cancelled'].includes(invoice.status) &&
            invoice.dueDate < today,
        ).length,
      },
      expenses: {
        total: expenses.length,
        totalAmount: sum(expenses.map(({ amount }) => amount)),
        pending: expenses.filter(({ status }) => status === 'Pending').length,
      },
      accounts: {
        total: accounts.length,
        assets: sum(
          accounts
            .filter(({ type }) => type === 'Asset')
            .map(({ balance }) => balance),
        ),
        liabilities: sum(
          accounts
            .filter(({ type }) => type === 'Liability')
            .map(({ balance }) => balance),
        ),
      },
    };
  }

  async listAccounts(user: AuthenticatedUser, branchId?: string) {
    const branches = await this.resolveBranches(user, branchId);
    return this.prisma.account.findMany({
      where: { branchId: { in: branches.map(({ id }) => id) }, isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        type: true,
        balance: true,
        branchId: true,
        branch: { select: { id: true, name: true } },
        _count: { select: { entries: true } },
      },
      orderBy: [{ code: 'asc' }, { name: 'asc' }],
    });
  }

  async listJournalEntries(user: AuthenticatedUser, branchId?: string) {
    const branches = await this.resolveBranches(user, branchId);
    const entries = await this.prisma.gLEntry.findMany({
      where: {
        reference: { startsWith: 'JRN-' },
        account: { branchId: { in: branches.map(({ id }) => id) } },
      },
      include: {
        account: { select: { id: true, code: true, name: true, type: true } },
      },
      orderBy: [{ entryDate: 'desc' }, { createdAt: 'desc' }],
      take: 2000,
    });
    type JournalSummary = {
      reference: string;
      entryDate: Date;
      description: string;
      debit: number;
      credit: number;
      lines: Array<{
        account: { id: string; code: string; name: string; type: string };
        debit: number;
        credit: number;
      }>;
    };
    const grouped = new Map<string, JournalSummary>();
    for (const entry of entries) {
      if (!entry.reference) continue;
      const journal: JournalSummary = grouped.get(entry.reference) ?? {
        reference: entry.reference,
        entryDate: entry.entryDate,
        description: entry.note ?? '',
        debit: 0,
        credit: 0,
        lines: [],
      };
      const debit = Number(entry.debit);
      const credit = Number(entry.credit);
      journal.debit += debit;
      journal.credit += credit;
      journal.lines.push({ account: entry.account, debit, credit });
      grouped.set(entry.reference, journal);
    }
    return [...grouped.values()];
  }

  async createJournalEntry(
    user: AuthenticatedUser,
    input: CreateJournalEntryDto,
    ip?: string,
  ) {
    const branch = await this.requireBranch(user, input.branchId);
    const entryDate = parseEntryDate(input.entryDate);
    const description = input.description.trim();
    const accountIds = input.lines.map(({ accountId }) => accountId);
    if (new Set(accountIds).size !== accountIds.length) {
      throw new BadRequestException(
        'Use each account only once in a journal entry',
      );
    }
    const debitCents = input.lines.reduce(
      (total, line) => total + cents(line.debit),
      0,
    );
    const creditCents = input.lines.reduce(
      (total, line) => total + cents(line.credit),
      0,
    );
    if (debitCents <= 0 || debitCents !== creditCents) {
      throw new BadRequestException(
        'Journal debits and credits must be equal and greater than zero',
      );
    }
    if (input.lines.some((line) => line.debit > 0 === line.credit > 0)) {
      throw new BadRequestException(
        'Each journal line must have either a debit or a credit',
      );
    }
    const accounts = await this.prisma.account.findMany({
      where: { id: { in: accountIds }, branchId: branch.id, isActive: true },
      select: { id: true, type: true },
    });
    if (accounts.length !== accountIds.length) {
      throw new BadRequestException(
        'All journal accounts must be active accounts in the selected branch',
      );
    }
    const accountTypes = new Map<string, string>(
      accounts.map(({ id, type }) => [id, type] as [string, string]),
    );
    const dateTag = entryDate.toISOString().slice(0, 10).replaceAll('-', '');
    const reference = `JRN-${dateTag}-${randomBytes(4).toString('hex').toUpperCase()}`;
    await this.prisma.$transaction(async (tx) => {
      await tx.gLEntry.createMany({
        data: input.lines.map((line) => ({
          accountId: line.accountId,
          debit: moneyFromCents(cents(line.debit)),
          credit: moneyFromCents(cents(line.credit)),
          entryDate,
          reference,
          note: description,
        })),
      });
      await Promise.all(
        input.lines.map((line) => {
          const debit = cents(line.debit);
          const credit = cents(line.credit);
          const debitNormal = ['Asset', 'Expense'].includes(
            accountTypes.get(line.accountId) ?? '',
          );
          const changeCents = debitNormal ? debit - credit : credit - debit;
          return tx.account.update({
            where: { id: line.accountId },
            data: {
              balance: {
                increment: new Prisma.Decimal(moneyFromCents(changeCents)),
              },
            },
          });
        }),
      );
      await this.audit.record(
        {
          action: 'accounting.journal_entry_posted',
          entityType: 'JournalEntry',
          entityId: reference,
          userId: user.id,
          ipAddress: ip,
          metadata: {
            branchId: branch.id,
            entryDate: input.entryDate,
            debitCents,
            creditCents,
            lineCount: input.lines.length,
          },
        },
        tx,
      );
    });
    return {
      reference,
      entryDate,
      description,
      debit: moneyFromCents(debitCents),
      credit: moneyFromCents(creditCents),
      lineCount: input.lines.length,
    };
  }

  async createAccount(
    user: AuthenticatedUser,
    input: CreateAccountRecordDto,
    ip?: string,
  ) {
    const branch = await this.requireBranch(user, input.branchId);
    try {
      const account = await this.prisma.account.create({
        data: {
          ...input,
          branchId: branch.id,
          code: input.code.trim().toUpperCase(),
          name: input.name.trim(),
          description: input.description?.trim() || null,
        },
      });
      await this.audit.record({
        action: 'accounting.account_created',
        entityType: 'Account',
        entityId: account.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { branchId: branch.id, code: account.code },
      });
      return account;
    } catch (error) {
      if (isPrismaError(error, 'P2002'))
        throw new ConflictException('An account already uses this code');
      throw error;
    }
  }

  async listInvoices(user: AuthenticatedUser, branchId?: string) {
    const branches = await this.resolveBranches(user, branchId);
    return this.prisma.invoice.findMany({
      where: { branchId: { in: branches.map(({ id }) => id) } },
      include: {
        items: true,
        payments: true,
        account: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, name: true } },
      },
      orderBy: [{ issueDate: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async createInvoice(
    user: AuthenticatedUser,
    input: CreateInvoiceRecordDto,
    ip?: string,
  ) {
    const branch = await this.requireBranch(user, input.branchId);
    const account = await this.prisma.account.findFirst({
      where: { id: input.accountId, branchId: branch.id, isActive: true },
      select: { id: true },
    });
    if (!account)
      throw new BadRequestException('Choose an active account in this branch');
    const issueDate = new Date(input.issueDate);
    const dueDate = new Date(input.dueDate);
    if (dueDate < issueDate)
      throw new BadRequestException(
        'The due date must be on or after the issue date',
      );
    try {
      const invoice = await this.prisma.invoice.create({
        data: {
          invoiceNo: input.invoiceNo.trim(),
          amount: input.amount,
          amountPaid: 0,
          status: 'Draft',
          issueDate,
          dueDate,
          description: input.description?.trim() || null,
          accountId: account.id,
          branchId: branch.id,
          customerId: input.customerId || null,
          createdBy: user.id,
        },
        include: { items: true },
      });
      await this.audit.record({
        action: 'accounting.invoice_created',
        entityType: 'Invoice',
        entityId: invoice.id,
        userId: user.id,
        ipAddress: ip,
        metadata: {
          branchId: branch.id,
          invoiceNo: invoice.invoiceNo,
          amount: input.amount,
        },
      });
      return invoice;
    } catch (error) {
      if (isPrismaError(error, 'P2002'))
        throw new ConflictException('An invoice already uses this number');
      throw error;
    }
  }

  async updateInvoiceStatus(
    user: AuthenticatedUser,
    id: string,
    status: 'Issued' | 'Cancelled',
    ip?: string,
  ) {
    const invoice = await this.requireInvoice(user, id);
    if (status === 'Issued' && invoice.status !== 'Draft')
      throw new BadRequestException('Only draft invoices can be issued');
    if (
      status === 'Cancelled' &&
      (!['Draft', 'Issued'].includes(invoice.status) ||
        Number(invoice.amountPaid) > 0)
    )
      throw new BadRequestException(
        'Only unpaid draft or issued invoices can be cancelled',
      );
    const updated = await this.prisma.invoice.update({
      where: { id },
      data: { status },
    });
    await this.audit.record({
      action: 'accounting.invoice_status_changed',
      entityType: 'Invoice',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
      metadata: { from: invoice.status, to: status },
    });
    return updated;
  }

  async listExpenses(user: AuthenticatedUser, branchId?: string) {
    const branches = await this.resolveBranches(user, branchId);
    const expenses = await this.prisma.expense.findMany({
      where: { branchId: { in: branches.map(({ id }) => id) } },
      include: { branch: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const submitters = await this.prisma.user.findMany({
      where: {
        id: { in: [...new Set(expenses.map(({ claimedBy }) => claimedBy))] },
      },
      select: { id: true, fullName: true },
    });
    const names = new Map<string, string>(
      submitters.map(({ id, fullName }) => [id, fullName] as [string, string]),
    );
    return expenses.map((expense) => ({
      ...expense,
      claimedByName: names.get(expense.claimedBy) ?? 'Former employee',
    }));
  }

  async createExpense(
    user: AuthenticatedUser,
    input: CreateExpenseRecordDto,
    ip?: string,
  ) {
    const branch = await this.requireBranch(user, input.branchId);
    try {
      const expense = await this.prisma.expense.create({
        data: {
          expenseNo: input.expenseNo.trim(),
          description: input.description.trim(),
          amount: input.amount,
          category: input.category.trim(),
          claimedBy: user.id,
          branchId: branch.id,
          status: 'Pending',
        },
      });
      await this.audit.record({
        action: 'accounting.expense_submitted',
        entityType: 'Expense',
        entityId: expense.id,
        userId: user.id,
        ipAddress: ip,
        metadata: {
          branchId: branch.id,
          expenseNo: expense.expenseNo,
          amount: input.amount,
        },
      });
      return expense;
    } catch (error) {
      if (isPrismaError(error, 'P2002'))
        throw new ConflictException('An expense already uses this number');
      throw error;
    }
  }

  async decideExpense(
    user: AuthenticatedUser,
    id: string,
    status: 'Approved' | 'Rejected' | 'Paid',
    ip?: string,
  ) {
    const expense = await this.prisma.expense.findUnique({ where: { id } });
    if (!expense) throw new NotFoundException('Expense not found');
    await this.requireBranch(user, expense.branchId);
    if (expense.claimedBy === user.id)
      throw new ForbiddenException('You cannot approve your own expense');
    if (status === 'Paid' && expense.status !== 'Approved')
      throw new BadRequestException(
        'Only approved expenses can be marked paid',
      );
    if (status !== 'Paid' && expense.status !== 'Pending')
      throw new BadRequestException(
        'Only pending expenses can be approved or rejected',
      );
    const updated = await this.prisma.expense.update({
      where: { id },
      data: { status, approvedBy: user.id },
    });
    await this.audit.record({
      action: 'accounting.expense_decision',
      entityType: 'Expense',
      entityId: id,
      userId: user.id,
      ipAddress: ip,
      metadata: { from: expense.status, to: status },
    });
    return updated;
  }

  async listPayments(user: AuthenticatedUser, branchId?: string) {
    const branches = await this.resolveBranches(user, branchId);
    return this.prisma.payment.findMany({
      where: { invoice: { branchId: { in: branches.map(({ id }) => id) } } },
      include: {
        invoice: {
          select: {
            id: true,
            invoiceNo: true,
            branchId: true,
            branch: { select: { name: true } },
          },
        },
      },
      orderBy: { paymentDate: 'desc' },
    });
  }

  async createPayment(
    user: AuthenticatedUser,
    input: CreatePaymentRecordDto,
    ip?: string,
  ) {
    const invoice = await this.requireInvoice(user, input.invoiceId);
    if (!['Issued', 'Partial'].includes(invoice.status))
      throw new BadRequestException(
        'Only issued invoices can receive payments',
      );
    const currentPaid = Number(invoice.amountPaid);
    const amount = Number(input.amount);
    if (currentPaid + amount > Number(invoice.amount) + 0.00001)
      throw new BadRequestException(
        'Payment exceeds the remaining invoice balance',
      );
    const newPaid = currentPaid + amount;
    const status = newPaid >= Number(invoice.amount) ? 'Paid' : 'Partial';
    const result = await this.prisma.$transaction(async (tx) => {
      const reserved = await tx.invoice.updateMany({
        where: {
          id: invoice.id,
          amountPaid: invoice.amountPaid,
          status: { in: ['Issued', 'Partial'] },
        },
        data: { amountPaid: newPaid, status },
      });
      if (reserved.count !== 1) {
        throw new ConflictException(
          'Invoice changed while the payment was being recorded. Refresh and retry.',
        );
      }
      const payment = await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          amount,
          paymentDate: new Date(input.paymentDate),
          paymentMethod: input.paymentMethod,
          referenceNo: input.referenceNo?.trim() || null,
          notes: input.notes?.trim() || null,
        },
      });
      const updatedInvoice = await tx.invoice.findUniqueOrThrow({
        where: { id: invoice.id },
      });
      await this.audit.record(
        {
          action: 'accounting.payment_recorded',
          entityType: 'Payment',
          entityId: payment.id,
          userId: user.id,
          ipAddress: ip,
          metadata: { invoiceId: invoice.id, amount, status },
        },
        tx,
      );
      return { payment, invoice: updatedInvoice };
    });
    return result;
  }

  async ledger(user: AuthenticatedUser, accountId: string, branchId?: string) {
    const account = await this.prisma.account.findUnique({
      where: { id: accountId },
      select: { id: true, branchId: true, name: true, code: true, type: true },
    });
    if (!account) throw new NotFoundException('Account not found');
    const branches = await this.resolveBranches(
      user,
      branchId ?? account.branchId,
    );
    if (!branches.some(({ id }) => id === account.branchId))
      throw new NotFoundException('Account not found');
    const entries = await this.prisma.gLEntry.findMany({
      where: { accountId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
    });
    return { account, entries };
  }

  private async resolveBranches(user: AuthenticatedUser, branchId?: string) {
    if (branchId) return [await this.requireBranch(user, branchId)];
    if (user.permissions.includes('branches.manage'))
      return this.prisma.branch.findMany({
        where: { isActive: true },
        select: { id: true },
      });
    if (!user.branch)
      throw new ForbiddenException(
        'Assign an operating branch before using accounting',
      );
    return [await this.requireBranch(user, user.branch.id)];
  }

  private async requireBranch(user: AuthenticatedUser, branchId: string) {
    if (
      !user.permissions.includes('branches.manage') &&
      user.branch?.id !== branchId
    )
      throw new ForbiddenException(
        'This accounting record is outside your branch',
      );
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, isActive: true },
      select: { id: true, name: true, code: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    return branch;
  }

  private async requireInvoice(user: AuthenticatedUser, id: string) {
    const invoice = await this.prisma.invoice.findUnique({ where: { id } });
    if (!invoice) throw new NotFoundException('Invoice not found');
    await this.requireBranch(user, invoice.branchId);
    return invoice;
  }
}

function sum(values: Array<number | { toNumber?: () => number }>) {
  return values.reduce<number>(
    (total, value) =>
      total +
      (typeof value === 'number'
        ? value
        : (value.toNumber?.() ?? Number(value))),
    0,
  );
}

function isPrismaError(
  error: unknown,
  code: string,
): error is { code: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
}

function cents(value: number) {
  return Math.round(value * 100);
}

function moneyFromCents(value: number) {
  return (value / 100).toFixed(2);
}

function parseEntryDate(value: string) {
  const datePart = value.slice(0, 10);
  const date = new Date(`${datePart}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(datePart) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== datePart
  ) {
    throw new BadRequestException('Choose a valid journal date');
  }
  return date;
}
