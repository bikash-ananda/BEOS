import { analyzeProject, AnalyticsInput } from './project-analytics';

const d = (value: string) => new Date(value);

const base = (): AnalyticsInput => ({
  now: d('2026-07-01'),
  status: 'ACTIVE',
  plannedStart: d('2026-06-01'),
  plannedEnd: d('2026-08-01'),
  actualStart: d('2026-06-01'),
  actualEnd: null,
  contractValue: 100000,
  budgetLines: [
    { category: 'MATERIAL', plannedAmount: 40000 },
    { category: 'LABOR', plannedAmount: 30000 },
  ],
  expenses: [
    { category: 'MATERIAL', amount: 30000, status: 'APPROVED' },
    { category: 'LABOR', amount: 5000, status: 'APPROVED' },
    { category: 'LABOR', amount: 2000, status: 'PENDING' },
    { category: 'OTHER', amount: 999, status: 'REJECTED' },
  ],
  revenues: [
    { amount: 30000, status: 'RECEIVED' },
    { amount: 20000, status: 'INVOICED' },
    { amount: 50000, status: 'PLANNED' },
  ],
  milestones: [
    { status: 'COMPLETED', weight: 2, dueDate: d('2026-06-15') },
    { status: 'IN_PROGRESS', weight: 2, dueDate: d('2026-06-25') },
    { status: 'PENDING', weight: 1, dueDate: d('2026-07-20') },
  ],
  tasks: [],
});

describe('analyzeProject', () => {
  it('computes weighted milestone progress', () => {
    const result = analyzeProject(base());
    expect(result.progress.percent).toBe(40);
    expect(result.progress.source).toBe('MILESTONES');
  });

  it('counts only approved expenses as actual cost and ignores rejected ones', () => {
    const { cost } = analyzeProject(base());
    expect(cost.totalBudget).toBe(70000);
    expect(cost.actualCost).toBe(35000);
    expect(cost.pendingCost).toBe(2000);
    expect(cost.remainingBudget).toBe(35000);
    expect(cost.byCategory.map((c) => c.category)).not.toContain('OTHER');
  });

  it('computes revenue, receivables and profit', () => {
    const result = analyzeProject(base());
    expect(result.revenue.invoiced).toBe(50000);
    expect(result.revenue.received).toBe(30000);
    expect(result.revenue.receivable).toBe(20000);
    expect(result.revenue.uninvoiced).toBe(50000);
    expect(result.profitability.profitToDate).toBe(15000);
    expect(result.profitability.cashProfitToDate).toBe(-5000);
    expect(result.profitability.forecastProfit).toBe(12500);
    expect(result.profitability.forecastMarginPercent).toBe(12.5);
  });

  it('computes earned value indices and flags the project RED', () => {
    const result = analyzeProject(base());
    expect(result.earnedValue.cpi).toBe(0.8);
    expect(result.earnedValue.spi).toBe(0.81);
    expect(result.earnedValue.estimateAtCompletion).toBe(87500);
    expect(result.schedule.overdueMilestones).toBe(1);
    expect(result.schedule.forecastDelayDays).toBe(14);
    expect(result.health.status).toBe('RED');
    expect(result.health.reasons[0]).toContain('CPI');
  });

  it('flags over-budget categories', () => {
    const input = base();
    input.expenses.push({
      category: 'MATERIAL',
      amount: 20000,
      status: 'APPROVED',
    });
    expect(analyzeProject(input).cost.overBudgetCategories).toEqual([
      'MATERIAL',
    ]);
  });

  it('never produces NaN for an empty project', () => {
    const result = analyzeProject({
      ...base(),
      budgetLines: [],
      expenses: [],
      revenues: [],
      milestones: [],
      contractValue: 0,
      plannedStart: null,
      plannedEnd: null,
      actualStart: null,
    });
    expect(result.progress.percent).toBe(0);
    expect(result.earnedValue.cpi).toBeNull();
    expect(result.profitability.forecastProfit).toBeNull();
    expect(result.health.status).toBe('GREEN');
  });

  it('handles lifecycle statuses', () => {
    expect(
      analyzeProject({ ...base(), status: 'PLANNING' }).health.status,
    ).toBe('NOT_STARTED');
    const done = analyzeProject({ ...base(), status: 'COMPLETED' });
    expect(done.progress.percent).toBe(100);
    expect(done.health.status).toBe('CLOSED');
  });
});
