import { monthKeyOf } from "./periods";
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
  const spentByCategory = new Map<string, number>();

  for (const record of recordsForMonth(records, month)) {
    if (record.type !== "expense") continue;
    spentByCategory.set(
      record.categoryId,
      (spentByCategory.get(record.categoryId) ?? 0) + record.amountMinor,
    );
  }

  return budgets
    .filter((budget) => budget.month === month)
    .map((budget) => {
      const spentMinor = spentByCategory.get(budget.categoryId) ?? 0;
      const percentUsed =
        budget.limitMinor === 0 ? 0 : Math.round((spentMinor / budget.limitMinor) * 100);
      const state: BudgetState =
        percentUsed >= 100 ? "over" : percentUsed >= 80 ? "close" : "within";

      return {
        budget,
        spentMinor,
        remainingMinor: budget.limitMinor - spentMinor,
        percentUsed,
        state,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);
}
