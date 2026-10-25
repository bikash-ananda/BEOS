import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ProjectRevenueStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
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
import { ProjectsService } from './projects.service';

const num = (value: Prisma.Decimal): number => value.toNumber();
const toDate = (value?: string): Date | undefined =>
  value ? new Date(value) : undefined;

@Injectable()
export class ProjectFinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly projects: ProjectsService,
  ) {}

  // ---------- Budget ----------

  async listBudget(user: AuthenticatedUser, projectId: string) {
    await this.projects.assertAccess(user, projectId);
    const lines = await this.prisma.projectBudgetLine.findMany({
      where: { projectId },
      orderBy: [{ category: 'asc' }, { createdAt: 'asc' }],
    });
    return lines.map((l) => ({ ...l, plannedAmount: num(l.plannedAmount) }));
  }

  async addBudgetLine(
    user: AuthenticatedUser,
    projectId: string,
    input: CreateBudgetLineDto,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    const line = await this.prisma.$transaction(async (tx) => {
      const created = await tx.projectBudgetLine.create({
        data: {
          projectId,
          category: input.category,
          description: input.description.trim(),
          plannedAmount: input.plannedAmount,
        },
      });
      await this.audit.record(
        {
          action: 'project.budget_added',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { lineId: created.id, amount: input.plannedAmount },
        },
        tx,
      );
      return created;
    });
    return { ...line, plannedAmount: num(line.plannedAmount) };
  }

  async updateBudgetLine(
    user: AuthenticatedUser,
    projectId: string,
    lineId: string,
    input: UpdateBudgetLineDto,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    await this.requireBudgetLine(projectId, lineId);
    const line = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.projectBudgetLine.update({
        where: { id: lineId },
        data: {
          category: input.category,
          description: input.description?.trim(),
          plannedAmount: input.plannedAmount,
        },
      });
      await this.audit.record(
        {
          action: 'project.budget_updated',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { lineId, fields: Object.keys(input) },
        },
        tx,
      );
      return updated;
    });
    return { ...line, plannedAmount: num(line.plannedAmount) };
  }

  async removeBudgetLine(
    user: AuthenticatedUser,
    projectId: string,
    lineId: string,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    await this.requireBudgetLine(projectId, lineId);
    await this.prisma.$transaction(async (tx) => {
      await tx.projectBudgetLine.delete({ where: { id: lineId } });
      await this.audit.record(
        {
          action: 'project.budget_removed',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { lineId },
        },
        tx,
      );
    });
    return { deleted: true };
  }

  // ---------- Expenses (cost entries) ----------

  async listExpenses(
    user: AuthenticatedUser,
    projectId: string,
    query: ExpenseListQueryDto,
  ) {
    await this.projects.assertAccess(user, projectId);
    const rows = await this.prisma.projectExpense.findMany({
      where: {
        projectId,
        ...(query.status ? { status: query.status } : {}),
        ...(query.category ? { category: query.category } : {}),
      },
      orderBy: { incurredOn: 'desc' },
      include: {
        submittedBy: { select: { id: true, fullName: true } },
        approvedBy: { select: { id: true, fullName: true } },
        budgetLine: { select: { id: true, description: true } },
      },
    });
    return rows.map((e) => ({ ...e, amount: num(e.amount) }));
  }

  async addExpense(
    user: AuthenticatedUser,
    projectId: string,
    input: CreateExpenseDto,
    ip?: string,
  ) {
    const project = await this.projects.assertEditor(user, projectId);
    if (project.status === 'CANCELLED') {
      throw new BadRequestException('Cannot add costs to a cancelled project');
    }
    if (input.budgetLineId) {
      await this.requireBudgetLine(projectId, input.budgetLineId);
    }
    const expense = await this.prisma.$transaction(async (tx) => {
      const created = await tx.projectExpense.create({
        data: {
          projectId,
          budgetLineId: input.budgetLineId,
          category: input.category,
          description: input.description.trim(),
          amount: input.amount,
          incurredOn: new Date(input.incurredOn),
          vendor: input.vendor?.trim(),
          reference: input.reference?.trim(),
          submittedById: user.id,
        },
      });
      await this.audit.record(
        {
          action: 'project.expense_submitted',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { expenseId: created.id, amount: input.amount },
        },
        tx,
      );
      return created;
    });
    return { ...expense, amount: num(expense.amount) };
  }

  async updateExpense(
    user: AuthenticatedUser,
    projectId: string,
    expenseId: string,
    input: UpdateExpenseDto,
    ip?: string,
  ) {
    const project = await this.projects.assertEditor(user, projectId);
    const existing = await this.requireExpense(projectId, expenseId);
    if (existing.status !== 'PENDING') {
      throw new BadRequestException('Only pending costs can be corrected');
    }
    if (
      existing.submittedById !== user.id &&
      project.managerId !== user.id &&
      !this.projects.canSeeAll(user)
    ) {
      throw new ForbiddenException('Only the submitter or project manager can correct a pending cost');
    }
    if (input.budgetLineId) await this.requireBudgetLine(projectId, input.budgetLineId);
    const updated = await this.prisma.$transaction(async (tx) => {
      const expense = await tx.projectExpense.update({
        where: { id: expenseId },
        data: {
          category: input.category,
          description: input.description?.trim(),
          amount: input.amount,
          incurredOn: toDate(input.incurredOn),
          vendor: input.vendor?.trim(),
          reference: input.reference?.trim(),
          budgetLineId: input.budgetLineId,
        },
      });
      await this.audit.record({
        action: 'project.expense_corrected',
        entityType: 'Project',
        entityId: projectId,
        userId: user.id,
        ipAddress: ip,
        metadata: {
          expenseId,
          changedFields: Object.keys(input),
          before: {
            category: existing.category,
            description: existing.description,
            amount: num(existing.amount),
            incurredOn: existing.incurredOn.toISOString(),
            vendor: existing.vendor,
            reference: existing.reference,
          },
          after: {
            category: expense.category,
            description: expense.description,
            amount: num(expense.amount),
            incurredOn: expense.incurredOn.toISOString(),
            vendor: expense.vendor,
            reference: expense.reference,
          },
        },
      }, tx);
      return expense;
    });
    return { ...updated, amount: num(updated.amount) };
  }

  async adjustApprovedExpense(
    user: AuthenticatedUser,
    projectId: string,
    expenseId: string,
    input: CreateExpenseAdjustmentDto,
    ip?: string,
  ) {
    if (
      !user.permissions.includes('projects.approve') ||
      (!user.roles.includes('Accountant') && !user.roles.includes('Super Admin'))
    ) {
      throw new ForbiddenException('Only accounting approvers can adjust approved costs');
    }
    await this.projects.assertAccess(user, projectId);
    const original = await this.requireExpense(projectId, expenseId);
    if (original.status !== 'APPROVED') {
      throw new BadRequestException('Adjustments require an approved cost');
    }
    if (input.amount === 0) {
      throw new BadRequestException('Enter a non-zero adjustment amount');
    }
    const adjustment = await this.prisma.$transaction(async (tx) => {
      const record = await tx.projectExpense.create({
        data: {
          projectId,
          category: original.category,
          description: `Accounting adjustment for ${original.description}: ${input.reason.trim()}`,
          amount: input.amount,
          incurredOn: new Date(),
          vendor: original.vendor,
          reference: `ADJUSTMENT:${original.id}`,
          status: 'APPROVED',
          submittedById: user.id,
          approvedById: user.id,
          approvedAt: new Date(),
        },
      });
      await this.audit.record({
        action: 'project.expense_adjustment_recorded',
        entityType: 'Project',
        entityId: projectId,
        userId: user.id,
        ipAddress: ip,
        metadata: {
          expenseId: original.id,
          adjustmentId: record.id,
          amount: input.amount,
          reason: input.reason.trim(),
        },
      }, tx);
      return record;
    });
    return { ...adjustment, amount: num(adjustment.amount) };
  }

  async decideExpense(
    user: AuthenticatedUser,
    projectId: string,
    expenseId: string,
    input: ExpenseDecisionDto,
    ip?: string,
  ) {
    if (
      !user.permissions.includes('projects.approve') ||
      (!user.roles.includes('Accountant') && !user.roles.includes('Super Admin'))
    ) {
      throw new ForbiddenException('Only accounting approvers can verify costs');
    }
    await this.projects.assertAccess(user, projectId);
    const expense = await this.requireExpense(projectId, expenseId);
    if (expense.status !== 'PENDING') {
      throw new BadRequestException('This cost has already been decided');
    }
    if (expense.submittedById === user.id) {
      throw new ForbiddenException('You cannot approve your own cost entry');
    }
    if (input.decision === 'REJECT' && !input.reason?.trim()) {
      throw new BadRequestException('A reason is required to reject a cost');
    }
    const approve = input.decision === 'APPROVE';
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.projectExpense.update({
        where: { id: expenseId },
        data: {
          status: approve ? 'APPROVED' : 'REJECTED',
          approvedById: user.id,
          approvedAt: new Date(),
          rejectionReason: approve ? null : input.reason?.trim(),
        },
      });
      await this.audit.record(
        {
          action: approve
            ? 'project.expense_approved'
            : 'project.expense_rejected',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { expenseId, amount: num(expense.amount) },
        },
        tx,
      );
      return result;
    });
    return { ...updated, amount: num(updated.amount) };
  }

  async removeExpense(
    user: AuthenticatedUser,
    projectId: string,
    expenseId: string,
    ip?: string,
  ) {
    const project = await this.projects.assertAccess(user, projectId);
    const expense = await this.requireExpense(projectId, expenseId);
    if (expense.status !== 'PENDING') {
      throw new BadRequestException('Only pending costs can be removed');
    }
    const allowed =
      expense.submittedById === user.id ||
      project.managerId === user.id ||
      this.projects.canSeeAll(user);
    if (!allowed) throw new ForbiddenException('You cannot remove this cost');
    await this.prisma.$transaction(async (tx) => {
      await tx.projectExpense.delete({ where: { id: expenseId } });
      await this.audit.record(
        {
          action: 'project.expense_removed',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { expenseId },
        },
        tx,
      );
    });
    return { deleted: true };
  }

  // ---------- Revenue ----------

  async listRevenue(user: AuthenticatedUser, projectId: string) {
    await this.projects.assertAccess(user, projectId);
    const rows = await this.prisma.projectRevenue.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => ({ ...r, amount: num(r.amount) }));
  }

  async addRevenue(
    user: AuthenticatedUser,
    projectId: string,
    input: CreateRevenueDto,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    const status = input.status ?? 'PLANNED';
    const dates = revenueDates(status, null, null, input, new Date());
    const revenue = await this.prisma.$transaction(async (tx) => {
      const created = await tx.projectRevenue.create({
        data: {
          projectId,
          description: input.description.trim(),
          amount: input.amount,
          status,
          dueOn: toDate(input.dueOn),
          invoicedOn: dates.invoicedOn,
          receivedOn: dates.receivedOn,
          reference: input.reference?.trim(),
        },
      });
      await this.audit.record(
        {
          action: 'project.revenue_added',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { revenueId: created.id, amount: input.amount, status },
        },
        tx,
      );
      return created;
    });
    return { ...revenue, amount: num(revenue.amount) };
  }

  async updateRevenue(
    user: AuthenticatedUser,
    projectId: string,
    revenueId: string,
    input: UpdateRevenueDto,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    const existing = await this.prisma.projectRevenue.findFirst({
      where: { id: revenueId, projectId },
    });
    if (!existing) throw new NotFoundException('Revenue entry not found');
    const status = input.status ?? existing.status;
    const dates = revenueDates(
      status,
      existing.invoicedOn,
      existing.receivedOn,
      input,
      new Date(),
    );
    const revenue = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.projectRevenue.update({
        where: { id: revenueId },
        data: {
          description: input.description?.trim(),
          amount: input.amount,
          status,
          dueOn: toDate(input.dueOn),
          invoicedOn: dates.invoicedOn,
          receivedOn: dates.receivedOn,
          reference: input.reference?.trim(),
        },
      });
      await this.audit.record(
        {
          action: 'project.revenue_updated',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { revenueId, from: existing.status, to: status },
        },
        tx,
      );
      return updated;
    });
    return { ...revenue, amount: num(revenue.amount) };
  }

  async removeRevenue(
    user: AuthenticatedUser,
    projectId: string,
    revenueId: string,
    ip?: string,
  ) {
    await this.projects.assertEditor(user, projectId);
    const existing = await this.prisma.projectRevenue.findFirst({
      where: { id: revenueId, projectId },
    });
    if (!existing) throw new NotFoundException('Revenue entry not found');
    if (existing.status === 'RECEIVED') {
      throw new BadRequestException(
        'Received revenue cannot be deleted; cancel it instead',
      );
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.projectRevenue.delete({ where: { id: revenueId } });
      await this.audit.record(
        {
          action: 'project.revenue_removed',
          entityType: 'Project',
          entityId: projectId,
          userId: user.id,
          ipAddress: ip,
          metadata: { revenueId },
        },
        tx,
      );
    });
    return { deleted: true };
  }

  // ---------- helpers ----------

  private async requireBudgetLine(projectId: string, lineId: string) {
    const line = await this.prisma.projectBudgetLine.findFirst({
      where: { id: lineId, projectId },
      select: { id: true },
    });
    if (!line) throw new NotFoundException('Budget line not found');
    return line;
  }

  private async requireExpense(projectId: string, expenseId: string) {
    const expense = await this.prisma.projectExpense.findFirst({
      where: { id: expenseId, projectId },
    });
    if (!expense) throw new NotFoundException('Cost entry not found');
    return expense;
  }
}

function revenueDates(
  status: ProjectRevenueStatus,
  existingInvoiced: Date | null,
  existingReceived: Date | null,
  input: { invoicedOn?: string; receivedOn?: string },
  now: Date,
): { invoicedOn: Date | null; receivedOn: Date | null } {
  const invoiced = status === 'INVOICED' || status === 'RECEIVED';
  const invoicedOn = invoiced
    ? (toDate(input.invoicedOn) ?? existingInvoiced ?? now)
    : null;
  const receivedOn =
    status === 'RECEIVED'
      ? (toDate(input.receivedOn) ?? existingReceived ?? now)
      : null;
  return { invoicedOn, receivedOn };
}
