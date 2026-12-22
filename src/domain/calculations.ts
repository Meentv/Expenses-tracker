import { monthKeyOf, shiftMonth } from "./periods";
import type { Budget, Transaction } from "./types";

export interface Totals {
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
}

export function totals(records: readonly Transaction[]): Totals {
  let incomeMinor = 0;
  let expenseMinor = 0;

  for (const record of records) {
    if (record.type === "income") incomeMinor += record.amountMinor;
    else expenseMinor += record.amountMinor;
  }

  return { incomeMinor, expenseMinor, netMinor: incomeMinor - expenseMinor };
}

export function recordsForMonth(
  records: readonly Transaction[],
  month: string,
): Transaction[] {
  return records.filter((record) => monthKeyOf(record.date) === month);
}

export function totalsForMonth(records: readonly Transaction[], month: string): Totals {
  return totals(recordsForMonth(records, month));
}

export interface CategorySpend {
  categoryId: string;
  amountMinor: number;
  /** Fraction of the month's spending, 0–1. */
  share: number;
}

export function spendingByCategory(
  records: readonly Transaction[],
  month: string,
): CategorySpend[] {
  const monthExpenses = recordsForMonth(records, month).filter(
    (record) => record.type === "expense",
  );

  const byCategory = new Map<string, number>();
  let monthTotal = 0;

  for (const record of monthExpenses) {
    byCategory.set(record.categoryId, (byCategory.get(record.categoryId) ?? 0) + record.amountMinor);
    monthTotal += record.amountMinor;
  }

  return [...byCategory.entries()]
    .map(([categoryId, amountMinor]) => ({
      categoryId,
      amountMinor,
      share: monthTotal === 0 ? 0 : amountMinor / monthTotal,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

export interface MonthSpending {
  month: string;
  amountMinor: number;
}

export function spendingTrend(records: readonly Transaction[], endingMonth: string): MonthSpending[] {
  const months = Array.from({ length: 6 }, (_, index) => shiftMonth(endingMonth, index - 5));
  const totalsByMonth = new Map(months.map((month) => [month, 0]));

  for (const record of records) {
    if (record.type !== "expense") continue;
    const month = monthKeyOf(record.date);
    if (totalsByMonth.has(month)) totalsByMonth.set(month, (totalsByMonth.get(month) ?? 0) + record.amountMinor);
  }

  return months.map((month) => ({ month, amountMinor: totalsByMonth.get(month) ?? 0 }));
}

export type BudgetState = "within" | "close" | "over";

export interface BudgetProgress {
  budget: Budget;
  spentMinor: number;
  remainingMinor: number;
  percentUsed: number;
  state: BudgetState;
}

export function budgetProgress(
  budgets: readonly Budget[],
  records: readonly Transaction[],
  month: string,
): BudgetProgress[] {
  const monthBudgets = budgets.filter((budget) => budget.month === month);
  if (monthBudgets.length === 0) return [];

  const limitMinor = monthBudgets.reduce((sum, budget) => sum + budget.limitMinor, 0);
  const spentMinor = recordsForMonth(records, month)
    .filter((record) => record.type === "expense")
    .reduce((sum, record) => sum + record.amountMinor, 0);
  const percentUsed = Math.round((spentMinor / limitMinor) * 100);
  const state: BudgetState = percentUsed >= 100 ? "over" : percentUsed >= 80 ? "close" : "within";
  const first = monthBudgets[0];
  const budget: Budget = { ...first, id: month, categoryId: undefined, limitMinor };

  return [{ budget, spentMinor, remainingMinor: limitMinor - spentMinor, percentUsed, state }];
}
