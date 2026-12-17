import { describe, expect, it } from "vitest";

import { EMPTY_FILTERS, filterTransactions, hasActiveFilters } from "./filters";
import type { Transaction } from "./types";

const record = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: "record-1",
  ownerId: "owner-1",
  type: "expense",
  title: "Groceries",
  amountMinor: 125_040,
  currency: "NGN",
  categoryId: "food",
  date: "2026-12-02",
  notes: "",
  createdAt: "2026-12-02T10:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z",
  ...overrides,
});

const records = [
  record({ id: "a", title: "Market run", amountMinor: 300_000, date: "2026-12-03" }),
  record({ id: "b", title: "Bus fare", categoryId: "transport", amountMinor: 50_000, date: "2026-12-01" }),
  record({
    id: "c",
    title: "December salary",
    type: "income",
    categoryId: "salary",
    amountMinor: 900_000,
    date: "2026-12-01",
  }),
];

describe("filterTransactions", () => {
  it("matches the search against title, notes and category name", () => {
    const byTitle = filterTransactions(records, { ...EMPTY_FILTERS, search: "market" });
    expect(byTitle.map((item) => item.id)).toEqual(["a"]);

    const byCategory = filterTransactions(records, { ...EMPTY_FILTERS, search: "transport" });
    expect(byCategory.map((item) => item.id)).toEqual(["b"]);
  });

  it("combines type, category and date range filters", () => {
    const result = filterTransactions(records, {
      ...EMPTY_FILTERS,
      type: "expense",
      from: "2026-12-02",
      to: "2026-12-31",
    });

    expect(result.map((item) => item.id)).toEqual(["a"]);
  });

  it("sorts by amount when asked", () => {
    const highest = filterTransactions(records, { ...EMPTY_FILTERS, sort: "highest" });
    expect(highest[0].id).toBe("c");

    const lowest = filterTransactions(records, { ...EMPTY_FILTERS, sort: "lowest" });
    expect(lowest[0].id).toBe("b");
  });

  it("returns nothing when a filter excludes everything", () => {
    expect(filterTransactions(records, { ...EMPTY_FILTERS, search: "rent" })).toEqual([]);
  });
});

describe("hasActiveFilters", () => {
  it("is false for the default view", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
  });

  it("is true as soon as one filter is used", () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, categoryId: "food" })).toBe(true);
  });
});
