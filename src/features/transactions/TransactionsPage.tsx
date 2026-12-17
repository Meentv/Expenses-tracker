import { useMemo, useState } from "react";

import { useDeleteTransaction, useSettings, useTransactions } from "../../data/queries";
import { CATEGORIES } from "../../domain/categories";
import {
  EMPTY_FILTERS,
  filterTransactions,
  hasActiveFilters,
  type TransactionFilters,
} from "../../domain/filters";
import type { Transaction } from "../../domain/types";
import { Button } from "../../ui/Button";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { EmptyState } from "../../ui/EmptyState";
import { controlClass } from "../../ui/Field";
import { PageHeader } from "../../ui/PageHeader";
import { Panel } from "../../ui/Panel";
import { useToast } from "../../ui/Toast";
import { TransactionDialog } from "./TransactionDialog";
import { TransactionTable } from "./TransactionTable";

const categoryFilterOptions = [
  { value: "all", label: "All categories" },
  ...CATEGORIES.map((category) => ({ value: category.id, label: category.label })),
];

export function TransactionsPage() {
  const transactions = useTransactions();
  const settings = useSettings();
  const deleteTransaction = useDeleteTransaction();
  const { notify } = useToast();

  const [filters, setFilters] = useState<TransactionFilters>(EMPTY_FILTERS);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

  const currency = settings.data?.currency ?? "NGN";
  const records = transactions.data ?? [];
  const visible = useMemo(() => filterTransactions(records, filters), [records, filters]);

  const update = <Key extends keyof TransactionFilters>(key: Key, value: TransactionFilters[Key]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (record: Transaction) => {
    setEditing(record);
    setDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteTransaction.mutateAsync(pendingDelete.id);
      notify("Transaction deleted.");
      setPendingDelete(null);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete the transaction.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ledger"
        title="Transactions"
        description="Every naira that came in or went out, searchable and editable."
        actions={
          <Button variant="primary" onClick={openCreate}>
            Record transaction
          </Button>
        }
      />

      <section aria-label="Filters" className="rounded-lg border border-line bg-surface px-5 py-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="sm:col-span-2" htmlFor="filter-search">
            <span className="mb-1 block text-[13px] font-medium text-ink">Search</span>
            <input
              id="filter-search"
              type="search"
              value={filters.search}
              onChange={(event) => update("search", event.target.value)}
              placeholder="Description, note or category"
              className={controlClass}
            />
          </label>

          <label htmlFor="filter-type">
            <span className="mb-1 block text-[13px] font-medium text-ink">Type</span>
            <select
              id="filter-type"
              value={filters.type}
              onChange={(event) => update("type", event.target.value as TransactionFilters["type"])}
              className={controlClass}
            >
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </label>

          <label htmlFor="filter-category">
            <span className="mb-1 block text-[13px] font-medium text-ink">Category</span>
            <select
              id="filter-category"
              value={filters.categoryId}
              onChange={(event) => update("categoryId", event.target.value)}
              className={controlClass}
            >
              {categoryFilterOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label htmlFor="filter-from">
            <span className="mb-1 block text-[13px] font-medium text-ink">From</span>
            <input
              id="filter-from"
              type="date"
              value={filters.from}
              onChange={(event) => update("from", event.target.value)}
              className={controlClass}
            />
          </label>

          <label htmlFor="filter-to">
            <span className="mb-1 block text-[13px] font-medium text-ink">To</span>
            <input
              id="filter-to"
              type="date"
              value={filters.to}
              onChange={(event) => update("to", event.target.value)}
              className={controlClass}
            />
          </label>

          <label htmlFor="filter-sort">
            <span className="mb-1 block text-[13px] font-medium text-ink">Sort</span>
            <select
              id="filter-sort"
              value={filters.sort}
              onChange={(event) => update("sort", event.target.value as TransactionFilters["sort"])}
              className={controlClass}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest amount</option>
              <option value="lowest">Lowest amount</option>
            </select>
          </label>

          <div className="flex items-end">
            <Button
              variant="ghost"
              onClick={() => setFilters(EMPTY_FILTERS)}
              disabled={!hasActiveFilters(filters)}
            >
              Clear filters
            </Button>
          </div>
        </div>
      </section>

      <Panel
        title="Records"
        description={
          records.length === 0
            ? "Nothing recorded yet."
            : `Showing ${visible.length} of ${records.length} records.`
        }
      >
        {transactions.isPending ? (
          <p role="status" className="py-6 text-sm text-muted">
            Reading your records…
          </p>
        ) : transactions.isError ? (
          <p role="alert" className="py-2 text-sm text-negative">
            {transactions.error instanceof Error
              ? transactions.error.message
              : "Your records could not be read."}
          </p>
        ) : records.length === 0 ? (
          <EmptyState
            title="Your ledger is empty"
            description="Record your first income or expense to start seeing totals, budgets and patterns."
            action={
              <Button variant="primary" onClick={openCreate}>
                Record a transaction
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No records match these filters"
            description="Try a different search term, widen the dates, or clear the filters."
            action={
              <Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <TransactionTable
            records={visible}
            currency={currency}
            onEdit={openEdit}
            onDelete={setPendingDelete}
          />
        )}
      </Panel>

      <TransactionDialog
        open={dialogOpen}
        record={editing}
        onClose={() => setDialogOpen(false)}
        onSaved={notify}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this transaction?"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” will be removed from your ledger and from any budget totals.`
            : ""
        }
        confirmLabel="Delete transaction"
        busy={deleteTransaction.isPending}
        onConfirm={confirmDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
