export type CostCategory =
  | 'MATERIAL'
  | 'LABOR'
  | 'EQUIPMENT'
  | 'SUBCONTRACT'
  | 'TRANSPORT'
  | 'TRAVEL'
  | 'SOFTWARE'
  | 'PERMITS'
  | 'ELECTRONIC_COMPONENT'
  | 'OVERHEAD'
  | 'OTHER';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type RevenueStatus = 'PLANNED' | 'INVOICED' | 'RECEIVED' | 'CANCELLED';
export type MilestoneState =
  'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type Health = 'GREEN' | 'AMBER' | 'RED' | 'NOT_STARTED' | 'CLOSED';

export interface AnalyticsInput {
  now: Date;
  status: string;
  plannedStart: Date | null;
  plannedEnd: Date | null;
  actualStart: Date | null;
  actualEnd: Date | null;
  contractValue: number;
  budgetLines: { category: CostCategory; plannedAmount: number }[];
  expenses: {
    category: CostCategory;
    amount: number;
    status: ApprovalStatus;
  }[];
  revenues: { amount: number; status: RevenueStatus }[];
  milestones: {
    status: MilestoneState;
    weight: number;
    dueDate: Date | null;
  }[];
  tasks: { status: string; dueAt: Date | null }[];
}

export interface CategoryBreakdown {
  category: CostCategory;
  budget: number;
  actual: number;
  pending: number;
  variance: number;
  usedPercent: number | null;
}

export interface ProjectAnalytics {
  progress: {
    percent: number;
    source: 'MILESTONES' | 'TASKS' | 'STATUS' | 'NONE';
    milestonesDone: number;
    milestonesTotal: number;
    tasksDone: number;
    tasksTotal: number;
  };
  cost: {
    totalBudget: number;
    actualCost: number;
    pendingCost: number;
    remainingBudget: number;
    usedPercent: number | null;
    byCategory: CategoryBreakdown[];
    overBudgetCategories: CostCategory[];
  };
  revenue: {
    contractValue: number;
    invoiced: number;
    received: number;
    receivable: number;
    uninvoiced: number;
  };
  profitability: {
    profitToDate: number;
    cashProfitToDate: number;
    forecastCostAtCompletion: number | null;
    forecastProfit: number | null;
    forecastMarginPercent: number | null;
  };
  schedule: {
    plannedDays: number | null;
    elapsedDays: number | null;
    expectedPercent: number | null;
    daysToPlannedEnd: number | null;
    overdueMilestones: number;
    overdueTasks: number;
    forecastEnd: Date | null;
    forecastDelayDays: number | null;
  };
  earnedValue: {
    plannedValue: number | null;
    earnedValue: number;
    actualCost: number;
    cpi: number | null;
    spi: number | null;
    estimateAtCompletion: number | null;
    varianceAtCompletion: number | null;
  };
  health: { status: Health; reasons: string[] };
}

const DAY_MS = 86_400_000;
const CLOSED = new Set(['COMPLETED', 'CANCELLED']);
const NOT_STARTED = new Set(['DRAFT', 'PLANNING']);

export const round2 = (value: number): number =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const daysBetween = (from: Date, to: Date): number =>
  Math.round((to.getTime() - from.getTime()) / DAY_MS);

function sum<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((total, item) => total + pick(item), 0);
}

export function analyzeProject(input: AnalyticsInput): ProjectAnalytics {
  const progress = computeProgress(input);
  const cost = computeCost(input);
  const revenue = computeRevenue(input);
  const schedule = computeSchedule(input, progress.percent);
  const earnedValue = computeEarnedValue(
    cost.totalBudget,
    cost.actualCost,
    progress.percent,
    schedule.expectedPercent,
  );
  const profitability = computeProfitability(
    input,
    revenue,
    cost.actualCost,
    earnedValue.estimateAtCompletion,
  );
  const health = computeHealth(
    input,
    progress.percent,
    cost,
    schedule,
    earnedValue,
    profitability,
  );
  return {
    progress,
    cost,
    revenue,
    profitability,
    schedule,
    earnedValue,
    health,
  };
}

function computeProgress(input: AnalyticsInput): ProjectAnalytics['progress'] {
  const milestones = input.milestones.filter((m) => m.status !== 'CANCELLED');
  const tasks = input.tasks.filter((t) => t.status !== 'CANCELLED');
  const milestonesDone = milestones.filter(
    (m) => m.status === 'COMPLETED',
  ).length;
  const tasksDone = tasks.filter((t) => t.status === 'COMPLETED').length;
  const base = {
    milestonesDone,
    milestonesTotal: milestones.length,
    tasksDone,
    tasksTotal: tasks.length,
  };

  if (input.status === 'COMPLETED') {
    return { percent: 100, source: 'STATUS', ...base };
  }
  const totalWeight = sum(milestones, (m) => Math.max(m.weight, 0));
  if (milestones.length > 0 && totalWeight > 0) {
    const doneWeight = sum(
      milestones.filter((m) => m.status === 'COMPLETED'),
      (m) => Math.max(m.weight, 0),
    );
    return {
      percent: round2((doneWeight / totalWeight) * 100),
      source: 'MILESTONES',
      ...base,
    };
  }
  if (tasks.length > 0) {
    return {
      percent: round2((tasksDone / tasks.length) * 100),
      source: 'TASKS',
      ...base,
    };
  }
  return { percent: 0, source: 'NONE', ...base };
}

function computeCost(input: AnalyticsInput): ProjectAnalytics['cost'] {
  const categories = new Set<CostCategory>([
    ...input.budgetLines.map((b) => b.category),
    ...input.expenses.map((e) => e.category),
  ]);
  const byCategory: CategoryBreakdown[] = [...categories]
    .map((category) => {
      const budget = sum(
        input.budgetLines.filter((b) => b.category === category),
        (b) => b.plannedAmount,
      );
      const actual = sum(
        input.expenses.filter(
          (e) => e.category === category && e.status === 'APPROVED',
        ),
        (e) => e.amount,
      );
      const pending = sum(
        input.expenses.filter(
          (e) => e.category === category && e.status === 'PENDING',
        ),
        (e) => e.amount,
      );
      const used = ratio(actual, budget);
      return {
        category,
        budget: round2(budget),
        actual: round2(actual),
        pending: round2(pending),
        variance: round2(budget - actual),
        usedPercent: used === null ? null : round2(used * 100),
      };
    })
    .filter((c) => c.budget > 0 || c.actual > 0 || c.pending > 0)
    .sort((a, b) => b.actual - a.actual);

  const totalBudget = round2(sum(input.budgetLines, (b) => b.plannedAmount));
  const actualCost = round2(
    sum(
      input.expenses.filter((e) => e.status === 'APPROVED'),
      (e) => e.amount,
    ),
  );
  const pendingCost = round2(
    sum(
      input.expenses.filter((e) => e.status === 'PENDING'),
      (e) => e.amount,
    ),
  );
  const used = ratio(actualCost, totalBudget);
  return {
    totalBudget,
    actualCost,
    pendingCost,
    remainingBudget: round2(totalBudget - actualCost),
    usedPercent: used === null ? null : round2(used * 100),
    byCategory,
    overBudgetCategories: byCategory
      .filter((c) => c.budget > 0 && c.actual > c.budget)
      .map((c) => c.category),
  };
}

function computeRevenue(input: AnalyticsInput): ProjectAnalytics['revenue'] {
  const live = input.revenues.filter((r) => r.status !== 'CANCELLED');
  const received = sum(
    live.filter((r) => r.status === 'RECEIVED'),
    (r) => r.amount,
  );
  const invoicedOpen = sum(
    live.filter((r) => r.status === 'INVOICED'),
    (r) => r.amount,
  );
  const invoiced = received + invoicedOpen;
  return {
    contractValue: round2(input.contractValue),
    invoiced: round2(invoiced),
    received: round2(received),
    receivable: round2(invoicedOpen),
    uninvoiced: round2(Math.max(input.contractValue - invoiced, 0)),
  };
}

function computeSchedule(
  input: AnalyticsInput,
  progressPercent: number,
): ProjectAnalytics['schedule'] {
  const start = input.actualStart ?? input.plannedStart;
  const end = input.plannedEnd;
  const plannedDays =
    input.plannedStart && end
      ? Math.max(daysBetween(input.plannedStart, end), 1)
      : null;
  const elapsedDays = start ? Math.max(daysBetween(start, input.now), 0) : null;
  const expected =
    start && end && end > start
      ? clamp(
          (input.now.getTime() - start.getTime()) /
            (end.getTime() - start.getTime()),
          0,
          1,
        ) * 100
      : null;

  const overdueMilestones = input.milestones.filter(
    (m) => !CLOSED.has(m.status) && m.dueDate !== null && m.dueDate < input.now,
  ).length;
  const overdueTasks = input.tasks.filter(
    (t) => !CLOSED.has(t.status) && t.dueAt !== null && t.dueAt < input.now,
  ).length;

  let forecastEnd: Date | null = null;
  let forecastDelayDays: number | null = null;
  if (
    start &&
    end &&
    elapsedDays !== null &&
    elapsedDays > 0 &&
    progressPercent > 0 &&
    !CLOSED.has(input.status)
  ) {
    const totalForecastDays = (elapsedDays / progressPercent) * 100;
    forecastEnd = new Date(start.getTime() + totalForecastDays * DAY_MS);
    forecastDelayDays = Math.max(daysBetween(end, forecastEnd), 0);
  }

  return {
    plannedDays,
    elapsedDays,
    expectedPercent: expected === null ? null : round2(expected),
    daysToPlannedEnd: end ? daysBetween(input.now, end) : null,
    overdueMilestones,
    overdueTasks,
    forecastEnd,
    forecastDelayDays,
  };
}

function computeEarnedValue(
  budget: number,
  actualCost: number,
  progressPercent: number,
  expectedPercent: number | null,
): ProjectAnalytics['earnedValue'] {
  const earned = (progressPercent / 100) * budget;
  const planned =
    expectedPercent === null ? null : (expectedPercent / 100) * budget;
  const cpi = actualCost > 0 && budget > 0 ? earned / actualCost : null;
  const spi = planned !== null && planned > 0 ? earned / planned : null;
  const eac =
    budget > 0 ? (cpi !== null && cpi > 0 ? budget / cpi : budget) : null;
  return {
    plannedValue: planned === null ? null : round2(planned),
    earnedValue: round2(earned),
    actualCost: round2(actualCost),
    cpi: cpi === null ? null : round2(cpi),
    spi: spi === null ? null : round2(spi),
    estimateAtCompletion: eac === null ? null : round2(eac),
    varianceAtCompletion: eac === null ? null : round2(budget - eac),
  };
}

function computeProfitability(
  input: AnalyticsInput,
  revenue: ProjectAnalytics['revenue'],
  actualCost: number,
  eac: number | null,
): ProjectAnalytics['profitability'] {
  const forecastCost = eac === null ? null : Math.max(eac, actualCost);
  const forecastProfit =
    forecastCost === null || input.contractValue <= 0
      ? null
      : input.contractValue - forecastCost;
  const margin =
    forecastProfit === null
      ? null
      : (forecastProfit / input.contractValue) * 100;
  return {
    profitToDate: round2(revenue.invoiced - actualCost),
    cashProfitToDate: round2(revenue.received - actualCost),
    forecastCostAtCompletion:
      forecastCost === null ? null : round2(forecastCost),
    forecastProfit: forecastProfit === null ? null : round2(forecastProfit),
    forecastMarginPercent: margin === null ? null : round2(margin),
  };
}

function computeHealth(
  input: AnalyticsInput,
  progressPercent: number,
  cost: ProjectAnalytics['cost'],
  schedule: ProjectAnalytics['schedule'],
  ev: ProjectAnalytics['earnedValue'],
  profit: ProjectAnalytics['profitability'],
): ProjectAnalytics['health'] {
  if (CLOSED.has(input.status)) return { status: 'CLOSED', reasons: [] };
  if (NOT_STARTED.has(input.status)) {
    return { status: 'NOT_STARTED', reasons: [] };
  }

  const red: string[] = [];
  const amber: string[] = [];

  if (ev.cpi !== null) {
    if (ev.cpi < 0.85) red.push(`Cost performance is poor (CPI ${ev.cpi})`);
    else if (ev.cpi < 0.95) amber.push(`Cost is trending over (CPI ${ev.cpi})`);
  }
  if (ev.spi !== null) {
    if (ev.spi < 0.8) red.push(`Schedule is far behind (SPI ${ev.spi})`);
    else if (ev.spi < 0.9) amber.push(`Schedule is slipping (SPI ${ev.spi})`);
  }
  if (cost.usedPercent !== null) {
    if (cost.usedPercent > 100) red.push('Budget is exhausted');
    else if (cost.usedPercent > 90 && progressPercent < 90) {
      amber.push('Over 90% of budget used before the work is nearly done');
    }
  }
  if (cost.overBudgetCategories.length > 0) {
    amber.push(`Over budget in: ${cost.overBudgetCategories.join(', ')}`);
  }
  if (profit.forecastProfit !== null && profit.forecastProfit < 0) {
    red.push('Forecast shows a loss at completion');
  } else if (
    profit.forecastMarginPercent !== null &&
    profit.forecastMarginPercent < 10
  ) {
    amber.push('Forecast margin is below 10%');
  }
  if (schedule.overdueMilestones > 0) {
    amber.push(`${schedule.overdueMilestones} overdue milestone(s)`);
  }
  if (schedule.overdueTasks > 0) {
    amber.push(`${schedule.overdueTasks} overdue task(s)`);
  }
  if (
    schedule.daysToPlannedEnd !== null &&
    schedule.daysToPlannedEnd < 0 &&
    progressPercent < 100
  ) {
    red.push(
      `Planned end date passed ${-schedule.daysToPlannedEnd} day(s) ago`,
    );
  }

  if (red.length > 0) return { status: 'RED', reasons: [...red, ...amber] };
  if (amber.length > 0) return { status: 'AMBER', reasons: amber };
  return { status: 'GREEN', reasons: [] };
}
