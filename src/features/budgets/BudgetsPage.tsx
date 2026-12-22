import { useMemo, useState } from "react";

import { useBudgets, useDeleteBudget, useSettings, useTransactions } from "../../data/queries";
import { budgetProgress, type BudgetProgress } from "../../domain/calculations";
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

function statusText(state: BudgetProgress["state"]): string {
  return state === "over" ? "Over the limit" : state === "close" ? "Getting close" : "Within the limit";
}

export function BudgetsPage() {
  const [month, setMonth] = useState(currentMonthKey());
  const transactions = useTransactions();
  const budgets = useBudgets();
  const settings = useSettings();
  const deleteBudget = useDeleteBudget();
  const { notify } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Budget | null>(null);
  const currency: CurrencyCode = settings.data?.currency ?? "NGN";
  const records = transactions.data ?? [];
  const progress = useMemo(() => budgetProgress(budgets.data ?? [], records, month)[0] ?? null, [budgets.data, records, month]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteBudget.mutateAsync(pendingDelete.id);
      notify("Monthly budget removed.");
      setPendingDelete(null);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not remove the budget.", "error");
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Planning"
        title="Monthly budget"
        description="One clear limit for all recorded spending this month."
        actions={<MonthPicker id="budgets-month" value={month} onChange={setMonth} />}
      />

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(15rem,0.7fr)]" aria-label={`Budget for ${monthLabel(month)}`}>
        <div className="relative overflow-hidden rounded-lg border border-line bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-faint">{monthLabel(month)}</p>
              <h2 className="mt-2 font-serif text-2xl text-ink">{progress ? formatMoney(progress.budget.limitMinor, currency) : "Your limit"}</h2>
              <p className="mt-2 text-sm text-muted">Overall limit across every spending category.</p>
            </div>
            {progress ? (
              <Button variant="secondary" onClick={() => setDialogOpen(true)}>Edit limit</Button>
            ) : (
              <Button variant="primary" onClick={() => setDialogOpen(true)}>Set a limit</Button>
            )}
          </div>

          {budgets.isPending ? (
            <p role="status" className="mt-10 text-sm text-muted">Reading this month’s budget…</p>
          ) : budgets.isError ? (
            <p role="alert" className="mt-8 text-sm text-negative">{budgets.error instanceof Error ? budgets.error.message : "The budget could not be read."}</p>
          ) : !progress ? (
            <EmptyState title="No limit set" description="Choose a monthly limit to compare with the expenses you record." />
          ) : (
            <div className="mt-10 border-t border-line pt-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-faint">Spent so far</p>
                  <p className="mt-1 font-serif text-3xl text-ink tnum">{formatMoney(progress.spentMinor, currency)}</p>
                </div>
                <p className={`pb-1 text-sm font-medium ${progress.state === "over" ? "text-negative" : progress.state === "close" ? "text-warning" : "text-positive"}`}>
                  {statusText(progress.state)}
                </p>
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Monthly budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, progress.percentUsed)}>
                <div className={`h-full ${progress.state === "over" ? "bg-negative" : progress.state === "close" ? "bg-warning" : "bg-primary"}`} style={{ width: `${Math.min(100, progress.percentUsed)}%` }} />
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-muted">
                <span>{progress.percentUsed}% used</span>
                <span>{progress.remainingMinor < 0 ? `${formatMoney(Math.abs(progress.remainingMinor), currency)} over` : `${formatMoney(progress.remainingMinor, currency)} remaining`}</span>
              </div>
            </div>
          )}
        </div>

        <aside className="flex flex-col justify-between rounded-lg bg-raised p-6 sm:p-7">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-faint">How this works</p>
            <h2 className="mt-2 font-serif text-xl text-ink">A simple monthly check</h2>
            <p className="mt-3 text-sm leading-6 text-muted">The app adds your recorded expenses for the selected month and compares them with one limit. Income does not reduce spending here.</p>
          </div>
          {progress && (
            <Button variant="ghost" className="mt-6 self-start" onClick={() => setPendingDelete(progress.budget)}>Remove this limit</Button>
          )}
        </aside>
      </section>

      <Panel title="Keep the number grounded" description="A budget is a planning limit. It does not change your recorded balance or represent a bank account.">
        <p className="text-sm leading-6 text-muted">Your balance remains the net of the income and expenses you have recorded.</p>
      </Panel>

      <BudgetDialog open={dialogOpen} month={month} existing={progress?.budget ?? null} onClose={() => setDialogOpen(false)} onSaved={notify} />
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Remove this monthly limit?"
        description={pendingDelete ? `The ${monthLabel(pendingDelete.month)} limit will be removed. Your transactions stay.` : ""}
        confirmLabel="Remove limit"
        busy={deleteBudget.isPending}
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
