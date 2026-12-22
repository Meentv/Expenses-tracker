import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useBudgets, useSettings, useTransactions } from "../../data/queries";
import {
  budgetProgress,
  spendingTrend,
  spendingByCategory,
  totalsForMonth,
  type BudgetProgress,
} from "../../domain/calculations";
import { categoryLabel } from "../../domain/categories";
import { formatMoney } from "../../domain/money";
import { currentMonthKey, formatDate, monthKeyOf, monthLabel } from "../../domain/periods";
import type { CurrencyCode } from "../../domain/types";
import { EmptyState } from "../../ui/EmptyState";
import { MonthPicker } from "../../ui/MonthPicker";
import { PageHeader } from "../../ui/PageHeader";
import { Panel } from "../../ui/Panel";

function money(minor: number, currency: CurrencyCode): string {
  return formatMoney(minor, currency);
}

function entryCount(count: number): string {
  return `${count} ${count === 1 ? "entry" : "entries"}`;
}

function BudgetRow({ row, currency }: { row: BudgetProgress; currency: CurrencyCode }) {
  const fill =
    row.state === "over" ? "bg-negative" : row.state === "close" ? "bg-warning" : "bg-primary";

  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-ink">{row.budget.categoryId ? categoryLabel(row.budget.categoryId) : "All spending"}</span>
        <span className="tnum text-muted">
          {money(row.spentMinor, currency)} of {money(row.budget.limitMinor, currency)}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className={`h-full ${fill}`} style={{ width: `${Math.min(100, row.percentUsed)}%` }} />
      </div>
      <p className="text-xs text-muted">
        {row.state === "over"
          ? `${money(Math.abs(row.remainingMinor), currency)} over the limit`
          : `${money(row.remainingMinor, currency)} left`}
        <span className="text-faint"> · {row.percentUsed}% used</span>
      </p>
    </li>
  );
}

export function OverviewPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const transactions = useTransactions();
  const budgets = useBudgets();
  const settings = useSettings();

  const currency = settings.data?.currency ?? "NGN";
  const records = transactions.data ?? [];

  const monthTotals = useMemo(() => totalsForMonth(records, month), [records, month]);
  const monthRecords = useMemo(
    () => records.filter((record) => monthKeyOf(record.date) === month),
    [records, month],
  );
  const categorySpend = useMemo(() => spendingByCategory(records, month), [records, month]);
  const trend = useMemo(() => spendingTrend(records, month), [records, month]);
  const progress = useMemo(
    () => budgetProgress(budgets.data ?? [], records, month),
    [budgets.data, records, month],
  );

  const budgetTotal = progress.reduce((sum, row) => sum + row.budget.limitMinor, 0);
  const budgetSpent = progress.reduce((sum, row) => sum + row.spentMinor, 0);
  const overallPercent =
    budgetTotal === 0 ? 0 : Math.round((budgetSpent / budgetTotal) * 100);
  const recent = monthRecords.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title={monthLabel(month)}
        description="What came in, what went out, and how this month sits against your limits."
        actions={<MonthPicker id="overview-month" value={month} onChange={setMonth} />}
      />

      {transactions.isPending ? (
        <p role="status" className="text-sm text-muted">
          Reading your records…
        </p>
      ) : transactions.isError ? (
        <p role="alert" className="rounded-md border border-negative/40 px-4 py-3 text-sm text-negative">
          {transactions.error instanceof Error
            ? transactions.error.message
            : "Your records could not be read."}
        </p>
      ) : (
        <>
          <section
            aria-label={`Summary for ${monthLabel(month)}`}
            className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3"
          >
            <div className="bg-surface p-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Recorded balance</p>
              <p
                className={`mt-2 font-serif text-[2.4rem] leading-none tnum ${
                  monthTotals.netMinor < 0 ? "text-negative" : "text-ink"
                }`}
              >
                {money(monthTotals.netMinor, currency)}
              </p>
              <p className="mt-2 text-xs text-muted">Net of income and spending you recorded</p>
            </div>
            <div className="bg-surface p-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Income</p>
              <p className="mt-2 font-serif text-2xl leading-none text-positive tnum">
                {money(monthTotals.incomeMinor, currency)}
              </p>
              <p className="mt-2 text-xs text-muted">
                {entryCount(monthRecords.filter((record) => record.type === "income").length)}
              </p>
            </div>
            <div className="bg-surface p-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Spending</p>
              <p className="mt-2 font-serif text-2xl leading-none text-negative tnum">
                {money(monthTotals.expenseMinor, currency)}
              </p>
              <p className="mt-2 text-xs text-muted">
                {entryCount(monthRecords.filter((record) => record.type === "expense").length)}
              </p>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel
              title="Budget"
              description={`One overall limit for ${monthLabel(month)}`}
              actions={
                <Link
                  to="/budgets"
                  className="text-[13px] font-medium text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
                >
                  Manage
                </Link>
              }
            >
              {progress.length === 0 ? (
                <p className="text-sm text-muted">
                  No limits set for this month yet. A budget turns spending into a decision instead
                  of a surprise.
                </p>
              ) : (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="text-muted">All recorded spending</span>
                      <span className="tnum text-ink">
                        {money(budgetSpent, currency)} / {money(budgetTotal, currency)}
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" aria-hidden="tru