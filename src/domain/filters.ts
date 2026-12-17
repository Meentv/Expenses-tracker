import { categoryLabel } from "./categories";
import type { Transaction, TransactionType } from "./types";

export type SortOrder = "newest" | "oldest" | "highest" | "lowest";

export interface TransactionFilters {
  search: string;
  type: "all" | TransactionType;
  categoryId: string;
  from: string;
  to: string;
  sort: SortOrder;
}

export const EMPTY_FILTERS: TransactionFilters = {
  search: "",
  type: "all",
  categoryId: "all",
  from: "",
  to: "",
  sort: "newest",
};

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.type !== "all" ||
    filters.categoryId !== "all" ||
    filters.from !== "" ||
    filters.to !== "" ||
    filters.sort !== "newest"
  );
}

export function filterTransactions(
  records: readonly Transaction[],
  filters: TransactionFilters,
): Transaction[] {
  const search = filters.search.trim().toLowerCase();

  const filtered = records.filter((record) => {
    if (filters.type !== "all" && record.type !== filters.type) return false;
    if (filters.categoryId !== "all" && record.categoryId !== filters.categoryId) return false;
    if (filters.from !== "" && record.date < filters.from) return false;
    if (filters.to !== "" && record.date > filters.to) return false;

    if (search !== "") {
      const haystack =
        `${record.title} ${record.notes} ${categoryLabel(record.categoryId)}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (filters.sort) {
    case "oldest":
      sorted.sort((a, b) =>
        a.date === b.date ? a.createdAt.localeCompare(b.createdAt) : a.date.localeCompare(b.date),
      );
      break;
    case "highest":
      sorted.sort((a, b) => b.amountMinor - a.amountMinor);
      break;
    case "lowest":
      sorted.sort((a, b) => a.amountMinor - b.amountMinor);
      break;
    default:
      sorted.sort((a, b) =>
        a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date),
      );
  }

  return sorted;
}
