"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button, EmptyState, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";
import type {
  ProjectAnalytics,
  ProjectBudgetLine,
  ProjectCostCategory,
  ProjectExpense,
  ProjectRevenue,
} from "@/lib/types";
import { formatMoney } from "./projects-workspace";

const categories: Array<{ value: ProjectCostCategory; label: string }> = [
  { value: "MATERIAL", label: "Materials" },
  { value: "ELECTRONIC_COMPONENT", label: "Electronic components" },
  { value: "LABOR", label: "Labor" },
  { value: "EQUIPMENT", label: "Equipment" },
  { value: "SUBCONTRACT", label: "Subcontractor" },
  { value: "TRANSPORT", label: "Transport" },
  { value: "TRAVEL", label: "Travel" },
  { value: "SOFTWARE", label: "Software" },
  { value: "PERMITS", label: "Permits" },
  { value: "OVERHEAD", label: "Overhead" },
  { value: "OTHER", label: "Other" },
];

export function ProjectFinancials({
  projectId,
  canEdit,
  canApprove,
  userId,
  analytics,
}: {
  projectId: string;
  canEdit: boolean;
  canApprove: boolean;
  userId: string;
  analytics: {
    data?: ProjectAnalytics;
    isPending: boolean;
    isError: boolean;
    error: Error | null;
    refetch: () => unknown;
  };
}) {
  const client = useQueryClient();
  const [showBudgetForm, setShowBudgetForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showRevenueForm, setShowRevenueForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ProjectExpense | null>(null);
  const [adjustmentTarget, setAdjustmentTarget] = useState<ProjectExpense | null>(null);
  const budget = useQuery({
    queryKey: ["projects", projectId, "budget"],
    queryFn: () =>
      apiFetch<ProjectBudgetLine[]>(`/projects/${projectId}/budget`),
  });
  const expenses = useQuery({
    queryKey: ["projects", projectId, "expenses"],
    queryFn: () =>
      apiFetch<ProjectExpense[]>(`/projects/${projectId}/expenses`),
  });
  const revenues = useQuery({
    queryKey: ["projects", projectId, "revenue"],
    queryFn: () => apiFetch<ProjectRevenue[]>(`/projects/${projectId}/revenue`),
  });
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({
        queryKey: ["projects", projectId, "analytics"],
      }),
      client.invalidateQueries({ queryKey: ["projects", projectId, "budget"] }),
      client.invalidateQueries({
        queryKey: ["projects", projectId, "expenses"],
      }),
      client.invalidateQueries({
        queryKey: ["projects", projectId, "revenue"],
      }),
    ]);
  };
  const addBudget = useMutation({
    mutationFn: (value: Record<string, unknown>) =>
      apiFetch<ProjectBudgetLine>(`/projects/${projectId}/budget`, {
        method: "POST",
        ...jsonBody(value),
      }),
    onSuccess: async () => {
      toast.success("Budget line added");
      setShowBudgetForm(false);
      await refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const addExpense = useMutation({
    mutationFn: (value: Record<string, unknown>) =>
      apiFetch<ProjectExpense>(`/projects/${projectId}/expenses`, {
        method: "POST",
        ...jsonBody(value),
      }),
    onSuccess: async () => {
      toast.success("Cost entry submitted for approval");
      setShowExpenseForm(false);
      await refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const updateExpense = useMutation({
    mutationFn: ({ expenseId, value }: { expenseId: string; value: Record<string, unknown> }) =>
      apiFetch<ProjectExpense>(`/projects/${projectId}/expenses/${expenseId}`, { method: "PATCH", ...jsonBody(value) }),
    onSuccess: async () => { toast.success("Pending cost updated"); setEditingExpense(null); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const removeExpense = useMutation({
    mutationFn: (expenseId: string) =>
      apiFetch(`/projects/${projectId}/expenses/${expenseId}`, { method: "DELETE" }),
    onSuccess: async () => { toast.success("Pending cost removed"); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const adjustExpense = useMutation({
    mutationFn: ({ expenseId, value }: { expenseId: string; value: Record<string, unknown> }) =>
      apiFetch<ProjectExpense>(`/projects/${projectId}/expenses/${expenseId}/adjustments`, { method: "POST", ...jsonBody(value) }),
    onSuccess: async () => { toast.success("Accounting adjustment recorded as a separate entry"); setAdjustmentTarget(null); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const decideExpense = useMutation({
    mutationFn: ({
      expenseId,
      decision,
      reason,
    }: {
      expenseId: string;
      decision: "APPROVE" | "REJECT";
      reason?: string;
    }) =>
      apiFetch<ProjectExpense>(
        `/projects/${projectId}/expenses/${expenseId}/decision`,
        { method: "POST", ...jsonBody({ decision, reason }) },
      ),
    onSuccess: async () => {
      toast.success("Cost entry decision recorded");
      await refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const addRevenue = useMutation({
    mutationFn: (value: Record<string, unknown>) =>
      apiFetch<ProjectRevenue>(`/projects/${projectId}/revenue`, {
        method: "POST",
        ...jsonBody(value),
      }),
    onSuccess: async () => {
      toast.success("Revenue entry added");
      setShowRevenueForm(false);
      await refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const result = analytics.data;

  return (
    <section
      className="project-finance"
      aria-labelledby="project-finance-heading"
    >
      <header className="project-finance-header">
        <div>
          <p className="rail-label">Authorized financial view</p>
          <h2 id="project-finance-heading">Budget and commercial position</h2>
          <p>
            Calculated from approved costs, pending expenses, project budget,
            and revenue records.
          </p>
        </div>
      </header>
      <QueryGate queries={[analytics]} label="Project financial analysis">
        {result && (
          <>
            <div className="project-finance-metrics">
              <Metric
                label="Budget"
                value={formatMoney(result.cost.totalBudget)}
                hint={`${result.cost.usedPercent == null ? "No approved budget" : `${result.cost.usedPercent}% used`}`}
              />
              <Metric
                label="Actual cost"
                value={formatMoney(result.cost.actualCost)}
                hint={`${formatMoney(result.cost.pendingCost)} pending approval`}
              />
              <Metric
                label="Remaining"
                value={formatMoney(result.cost.remainingBudget)}
                hint="Budget less approved costs"
              />
              <Metric
                label="Invoiced"
                value={formatMoney(result.revenue.invoiced)}
                hint={`${formatMoney(result.revenue.receivable)} receivable`}
              />
              <Metric
                label="Forecast margin"
                value={
                  result.profitability.forecastMarginPercent == null
                    ? "Not available"
                    : `${result.profitability.forecastMarginPercent}%`
                }
                hint={
                  result.profitability.forecastProfit == null
                    ? "Insufficient cost data"
                    : `${formatMoney(result.profitability.forecastProfit)} forecast profit`
                }
              />
            </div>
            <div className="project-finance-grid">
              <section
                className="project-finance-panel"
                aria-labelledby="project-budget-heading"
              >
                <header>
                  <div>
                    <h3 id="project-budget-heading">Budget lines</h3>
                    <p>Planned spend by cost category</p>
                  </div>
                  {canEdit && (
                    <Button
                      variant="secondary"
                      onClick={() => setShowBudgetForm((value) => !value)}
                    >
                      <Plus /> Add line
                    </Button>
                  )}
                </header>
                {showBudgetForm && canEdit && (
                  <BudgetForm
                    pending={addBudget.isPending}
                    onCancel={() => setShowBudgetForm(false)}
                    onSave={(value) => addBudget.mutate(value)}
                  />
                )}
                <QueryGate queries={[budget]} label="Budget lines">
                  {budget.data?.length ? (
                    <div className="project-finance-list">
                      {budget.data.map((line) => (
                        <div key={line.id}>
                          <span>
                            <strong>{line.description}</strong>
                            <small>{categoryLabel(line.category)}</small>
                          </span>
                          <strong>{formatMoney(line.plannedAmount)}</strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState title="No budget lines">
                      Add planned costs to make budget variance visible.
                    </EmptyState>
                  )}
                </QueryGate>
              </section>
              <section
                className="project-finance-panel"
                aria-labelledby="project-costs-heading"
              >
                <header>
                  <div>
                    <h3 id="project-costs-heading">Costs</h3>
                    <p>Expense records and approval state</p>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => setShowExpenseForm((value) => !value)}
                  >
                    <Plus /> Submit cost
                  </Button>
                </header>
                {(showExpenseForm || editingExpense) && (
                  <ExpenseForm
                    initial={editingExpense ?? undefined}
                    budgetLines={budget.data ?? []}
                    pending={addExpense.isPending || updateExpense.isPending}
                    onCancel={() => { setShowExpenseForm(false); setEditingExpense(null); }}
                    onSave={(value) => editingExpense
                      ? updateExpense.mutate({ expenseId: editingExpense.id, value })
                      : addExpense.mutate(value)}
                  />
                )}
                {adjustmentTarget && (
                  <ExpenseAdjustmentForm
                    pending={adjustExpense.isPending}
                    onCancel={() => setAdjustmentTarget(null)}
                    onSave={(value) => adjustExpense.mutate({ expenseId: adjustmentTarget.id, value })}
                  />
                )}
                <QueryGate queries={[expenses]} label="Project costs">
                  {expenses.data?.length ? (
                    <div className="project-finance-list">
                      {expenses.data.map((expense) => (
                        <div key={expense.id} className="project-expense-row">
                          <span>
                            <strong>{expense.description}</strong>
                            <small>
                              {categoryLabel(expense.category)} ·{" "}
                              {formatDate(expense.incurredOn)} ·{" "}
                              {expense.submittedBy.fullName}
                            </small>
                          </span>
                          <span className="project-expense-value">
                            <strong>{formatMoney(expense.amount)}</strong>
                            <small
                              className={`expense-status expense-${expense.status.toLowerCase()}`}
                            >
                              {expense.status.toLowerCase()}
                            </small>
                          </span>
                          {canEdit && expense.status === "PENDING" && (
                            <span className="project-expense-actions">
                              <Button type="button" variant="quiet" onClick={() => { setShowExpenseForm(false); setEditingExpense(expense); }}>Edit pending</Button>
                              <Button type="button" variant="quiet" disabled={removeExpense.isPending} onClick={() => {
                                if (window.confirm("Remove this pending cost entry?")) removeExpense.mutate(expense.id);
                              }}>Remove</Button>
                            </span>
                          )}
                          {canApprove && expense.status === "APPROVED" && !expense.reference?.startsWith("ADJUSTMENT:") && (
                            <span className="project-expense-actions">
                              <Button type="button" variant="quiet" onClick={() => { setShowExpenseForm(false); setEditingExpense(null); setAdjustmentTarget(expense); }}>Record adjustment</Button>
                            </span>
                          )}
                          {canApprove &&
                            expense.status === "PENDING" &&
                            expense.submittedById !== userId && (
                              <span className="project-expense-actions">
                                <Button
                                  type="button"
                                  variant="quiet"
                                  disabled={decideExpense.isPending}
                                  onClick={() =>
                                    decideExpense.mutate({
                                      expenseId: expense.id,
                                      decision: "APPROVE",
                                    })
                                  }
                                >
                                  Approve
                                </Button>
                                <Button
                                  type="button"
                                  variant="quiet"
                                  disabled={decideExpense.isPending}
                                  onClick={() => {
                                    const reason = window.prompt(
                                      "Reason for rejecting this cost entry",
                                    );
                                    if (reason?.trim())
                                      decideExpense.mutate({
                                        expenseId: expense.id,
                                        decision: "REJECT",
                                        reason: reason.trim(),
                                      });
                                  }}
                                >
                                  Reject
                                </Button>
                              </span>
                            )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState title="No cost entries">
                      Project expenses appear here with their approval status.
                    </EmptyState>
                  )}
                </QueryGate>
              </section>
              <section
                className="project-finance-panel"
                aria-labelledby="project-revenue-heading"
              >
                <header>
                  <div>
                    <h3 id="project-revenue-heading">Revenue</h3>
                    <p>Contract and billing records</p>
                  </div>
                  {canEdit && (
                    <Button
                      variant="secondary"
                      onClick={() => setShowRevenueForm((value) => !value)}
                    >
                      <Plus /> Add revenue
                    </Button>
                  )}
                </header>
                {showRevenueForm && canEdit && (
                  <RevenueForm
                    pending={addRevenue.isPending}
                    onCancel={() => setShowRevenueForm(false)}
                    onSave={(value) => addRevenue.mutate(value)}
                  />
                )}
                <QueryGate queries={[revenues]} label="Project revenue">
                  {revenues.data?.length ? (
                    <div className="project-finance-list">
                      {revenues.data.map((revenue) => (
                        <div key={revenue.id}>
                          <span>
                            <strong>{revenue.description}</strong>
                            <small>
                              {revenue.status.toLowerCase()} ·{" "}
                              {revenue.dueOn
                                ? `Due ${formatDate(revenue.dueOn)}`
                                : "No due date"}
                            </small>
                          </span>
                          <strong>{formatMoney(revenue.amount)}</strong>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState title="No revenue entries">
                      Track invoiced and received amounts alongside the
                      contract.
                    </EmptyState>
                  )}
                </QueryGate>
              </section>
            </div>
          </>
        )}
      </QueryGate>
    </section>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <article>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </article>
  );
}

function BudgetForm({
  pending,
  onCancel,
  onSave,
}: {
  pending: boolean;
  onCancel: () => void;
  onSave: (value: Record<string, unknown>) => void;
}) {
  return (
    <form
      className="project-inline-form"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        onSave({
          category: form.get("category"),
          description: String(form.get("description") ?? "").trim(),
          plannedAmount: Number(form.get("amount")),
        });
      }}
    >
      <label className="field">
        <span>Description</span>
        <input name="description" required minLength={2} maxLength={300} />
      </label>
      <div className="project-form-grid">
        <label className="field">
          <span>Category</span>
          <CategorySelect />
        </label>
        <label className="field">
          <span>Planned amount (NPR)</span>
          <input name="amount" type="number" min="0" step="0.01" required />
        </label>
      </div>
      <FormActions
        pending={pending}
        onCancel={onCancel}
        label="Add budget line"
      />
    </form>
  );
}

function ExpenseForm({
  initial,
  budgetLines,
  pending,
  onCancel,
  onSave,
}: {
  initial?: ProjectExpense;
  budgetLines: ProjectBudgetLine[];
  pending: boolean;
  onCancel: () => void;
  onSave: (value: Record<string, unknown>) => void;
}) {
  return (
    <form
      className="project-inline-form"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const incurredOn = String(form.get("incurredOn") ?? "");
        const budgetLineId = String(form.get("budgetLineId") ?? "");
        onSave({
          category: form.get("category"),
          description: String(form.get("description") ?? "").trim(),
          amount: Number(form.get("amount")),
          incurredOn: incurredOn
            ? new Date(`${incurredOn}T00:00:00`).toISOString()
            : undefined,
          vendor: String(form.get("vendor") ?? "").trim() || undefined,
          ...(budgetLineId && { budgetLineId }),
        });
      }}
    >
      <label className="field">
        <span>Description</span>
        <input name="description" required minLength={2} maxLength={300} defaultValue={initial?.description ?? ""} />
      </label>
      <div className="project-form-grid">
        <label className="field">
          <span>Category</span>
          <CategorySelect value={initial?.category} />
        </label>
        <label className="field">
          <span>Amount (NPR)</span>
          <input name="amount" type="number" min="0.01" step="0.01" required defaultValue={initial?.amount ?? ""} />
        </label>
        <label className="field">
          <span>Incurred on</span>
          <input
            name="incurredOn"
            type="date"
            required
            defaultValue={initial?.incurredOn ? new Date(initial.incurredOn).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)}
          />
        </label>
        <label className="field">
          <span>Vendor</span>
          <input name="vendor" maxLength={160} defaultValue={initial?.vendor ?? ""} />
        </label>
      </div>
      {budgetLines.length > 0 && (
        <label className="field">
          <span>Budget line</span>
          <select name="budgetLineId" defaultValue={initial?.budgetLineId ?? ""}>
            <option value="">No linked line</option>
            {budgetLines.map((line) => (
              <option key={line.id} value={line.id}>
                {line.description}
              </option>
            ))}
          </select>
        </label>
      )}
      <FormActions pending={pending} onCancel={onCancel} label={initial ? "Save pending changes" : "Submit cost"} />
    </form>
  );
}

function ExpenseAdjustmentForm({ pending, onCancel, onSave }: {
  pending: boolean;
  onCancel: () => void;
  onSave: (value: Record<string, unknown>) => void;
}) {
  return (
    <form className="project-inline-form" onSubmit={(event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      onSave({ amount: Number(form.get("amount")), reason: String(form.get("reason") ?? "").trim() });
    }}>
      <h3>Accounting adjustment</h3>
      <p>Enter a positive or negative correction. The approved cost stays unchanged and this creates a separate audited entry.</p>
      <label className="field"><span>Adjustment amount (NPR; negative reduces the cost)</span><input name="amount" type="number" step="0.01" min="-999999999999" max="999999999999" required /></label>
      <label className="field"><span>Reason</span><textarea name="reason" minLength={3} maxLength={500} required rows={3} /></label>
      <FormActions pending={pending} onCancel={onCancel} label="Record adjustment" />
    </form>
  );
}

function RevenueForm({
  pending,
  onCancel,
  onSave,
}: {
  pending: boolean;
  onCancel: () => void;
  onSave: (value: Record<string, unknown>) => void;
}) {
  return (
    <form
      className="project-inline-form"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const dueOn = String(form.get("dueOn") ?? "");
        onSave({
          description: String(form.get("description") ?? "").trim(),
          amount: Number(form.get("amount")),
          status: form.get("status"),
          ...(dueOn && { dueOn: new Date(`${dueOn}T00:00:00`).toISOString() }),
          reference: String(form.get("reference") ?? "").trim() || undefined,
        });
      }}
    >
      <label className="field">
        <span>Description</span>
        <input name="description" required minLength={2} maxLength={300} />
      </label>
      <div className="project-form-grid">
        <label className="field">
          <span>Amount (NPR)</span>
          <input name="amount" type="number" min="0.01" step="0.01" required />
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status">
            <option value="PLANNED">Planned</option>
            <option value="INVOICED">Invoiced</option>
            <option value="RECEIVED">Received</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>
        <label className="field">
          <span>Due date</span>
          <input name="dueOn" type="date" />
        </label>
        <label className="field">
          <span>Reference</span>
          <input name="reference" maxLength={120} />
        </label>
      </div>
      <FormActions pending={pending} onCancel={onCancel} label="Add revenue" />
    </form>
  );
}

function CategorySelect({ value }: { value?: ProjectCostCategory }) {
  return (
    <select name="category" defaultValue={value ?? "MATERIAL"}>
      {categories.map((category) => (
        <option key={category.value} value={category.value}>
          {category.label}
        </option>
      ))}
    </select>
  );
}

function FormActions({
  pending,
  onCancel,
  label,
}: {
  pending: boolean;
  onCancel: () => void;
  label: string;
}) {
  return (
    <div className="project-inline-actions">
      <Button type="button" variant="quiet" onClick={onCancel}>
        Cancel
      </Button>
      <Button disabled={pending}>{pending ? "Saving…" : label}</Button>
    </div>
  );
}

function categoryLabel(category: ProjectCostCategory) {
  return categories.find((item) => item.value === category)?.label ?? category;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not dated";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not dated"
    : new Intl.DateTimeFormat("en-NP", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(date);
}
