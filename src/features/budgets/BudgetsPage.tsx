import { useMemo, useState } from "react";

import { useBudgets, useDeleteBudget, useSettings, useTransactions } from "../../data/queries";
import {
  budgetProgress,
  spendingByCategory,
  type BudgetProgress,
} from "../../domain/calculations";
import { categoryLabel } from "../../domain/categories";
import { formatMoney } from "../../domain/money";
import { currentMonthKey, monthLabel } from "../../domain/periods";
import type { Budget, CurrencyCode } from "../../domain/types";
import { Button } from "../../ui/Button";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { EmptyState } from "../../ui/EmptyState";
import { MonthPicker } from "../../ui/MonthPicker";
import { PageHeader } from "../../ui/PageHeader";
import { Panel } from "../../ui/Panel";
import { useToast } from "../../ui/Toast";
import { BudgetDialog } from "./BudgetDialog";

function stateLabel(state: BudgetProgress["state"]): string {
  if (state === "over") return "Over";
  if (state === "close") return "Close";
  return "Within";
}

function stateClass(state: BudgetProgress["state"]): string {
  if (state === "over") return "text-negative";
  if (state === "close") return "text-warning";
  return "text-positive";
}

function categoryCount(count: number): string {
  return `${count} ${count === 1 ? "category" : "categories"}`;
}

export function BudgetsPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const transactions = useTransactions();
  const budgets = useBudgets();
  const settings = useSettings();
  const deleteBudget = useDeleteBudget();
  const { notify } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Budget | null>(null);

  const currency: CurrencyCode = settings.data?.currency ?? "NGN";
  const records = transactions.data ?? [];
  const progress = useMemo(
    () => budgetProgress(budgets.data ?? [], records, month),
    [budgets.data, records, month],
  );

  const monthBudgets = useMemo(
    () => (budgets.data ?? []).filter((budget) => budget.month === month),
    [budgets.data, month],
  );

  const budgetTotal = progress.reduce((sum, row) => sum + row.budget.limitMinor, 0);
  const budgetSpent = progress.reduce((sum, row) => sum + row.spentMinor, 0);

  const budgetedIds = new Set(progress.map((row) => row.budget.categoryId));
  const unbudgetedSpend = spendingByCategory(records, month)
    .filter((item) => !budgetedIds.has(item.categoryId))
    .reduce((sum, item) => sum + item.amountMinor, 0);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (budget: Budget) => {
    setEditing(budget);
    setDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteBudget.mutateAsync(pendingDelete.id);
      notify("Budget removed.");
      setPendingDelete(null);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not remove the budget.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Planning"
        title="Budgets"
        description="A limit per category, so overspending shows up before the month ends."
        actions={
          <>
            <MonthPicker id="budgets-month" value={month} onChange={setMonth} />
            <Button variant="primary" onClick={openCreate}>
              Set a budget
            </Button>
          </>
        }
      />

      <section
        aria-label={`Budget summary for ${monthLabel(month)}`}
        className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3"
      >
        <div className="bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Budgeted</p>
          <p className="mt-2 font-serif text-2xl leading-none tnum">
            {formatMoney(budgetTotal, currency)}
          </p>
          <p className="mt-2 text-xs text-muted">{categoryCount(monthBudgets.length)}</p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Spent against limits</p>
          <p className="mt-2 font-serif text-2xl leading-none tnum">
            {formatMoney(budgetSpent, currency)}
          </p>
          <p className="mt-2 text-xs text-muted">
            {budgetTotal === 0 ? "No limits yet" : `${Math.round((budgetSpent / budgetTotal) * 100)}% of budgeted`}
          </p>
        </div>
        <div className="bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Outside budgets</p>
          <p className="mt-2 font-serif text-2xl leading-none tnum">
            {formatMoney(unbudgetedSpend, currency)}
          </p>
          <p className="mt-2 text-xs text-muted">Spending in unbudgeted categories</p>
        </div>
      </section>

      <Panel
        title={`Limits for ${monthLabel(month)}`}
        description="Spending is measured from your recorded expenses."
      >
        {budgets.isPending ? (
          <p role="status" className="py-6 text-sm text-muted">
            Reading your budgets…
          </p>
        ) : budgets.isError ? (
          <p role="alert" className="py-2 text-sm text-negative">
            {budgets.error instanceof Error
              ? budgets.error.message
              : "Your budgets could not be read."}
          </p>
        ) : progress.length === 0 ? (
          <EmptyState
            title="No limits for this month"
            description="Set a limit on the categories you want to control — food, transport, data, anything you spend on."
            action={
              <Button variant="primary" onClick={openCreate}>
                Set a budget
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-sm">
              <caption className="sr-only">Budgets for {monthLabel(month)}</caption>
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.14em] text-faint">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Category
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">
                    Limit
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">
                    Spent
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Progress
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {progress.map((row) => (
                  <tr key={row.budget.id} className="border-b border-line/70 align-middle last:border-0">
                    <td className="py-3 pr-3 text-ink">{categoryLabel(row.budget.categoryId)}</td>
                    <td className="whitespace-nowrap py-3 pr-3 text-right tnum text-muted">
                      {formatMoney(row.budget.limitMinor, currency)}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-3 text-right tnum text-muted">
                      {formatMoney(row.spentMinor, currency)}
                    </td>
                    <td className="w-40 py-3 pr-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                        <div
                          className={`h-full ${
                            row.state === "over"
                              ? "bg-negative"
                              : row.state === "close"
                                ? "bg-warning"
                                : "bg-primary"
                          }`}
                          style={{ width: `${Math.min(100, row.percentUsed)}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {row.state === "over"
                          ? `${formatMoney(Math.abs(row.remainingMinor), currency)} over`
                          : `${formatMoney(row.remainingMinor, currency)} left`}
                      </p>
                    </td>
                    <td className={`whitespace-nowrap py-3 pr-3 ${stateClass(row.state)}`}>
                      {stateLabel(row.state)}
                    </td>
                    <td className="whitespace-nowrap py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(row.budget)}>
                        Edit<span className="sr-only"> {categoryLabel(row.budget.categoryId)} budget</span>
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setPendingDelete(row.budget)}>
                        Delete<span className="sr-only"> {categoryLabel(row.budget.categoryId)} budget</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <BudgetDialog
        open={dialogOpen}
        month={month}
        existing={editing}
        takenCategoryIds={monthBudgets.map((budget) => budget.categoryId)}
        onClose={() => setDialogOpen(false)}
        onSaved={notify}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Remove this budget?"
        description={
          pendingDelete
            ? `The limit for ${categoryLabel(pendingDelete.categoryId)} in ${monthLabel(pendingDelete.month)} will be removed. Your transactions stay.`
            : ""
        }
        confirmLabel="Remove budget"
        busy={deleteBudget.isPending}
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
