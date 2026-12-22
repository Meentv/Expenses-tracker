import { describe, expect, it } from "vitest";

import { budgetProgress, spendingByCategory, spendingTrend, totals, totalsForMonth } from "./calculations";
import type { Budget, Transaction } from "./types";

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

const budget = (overrides: Partial<Budget> = {}): Budget => ({
  id: "budget-1",
  ownerId: "owner-1",
  month: "2026-12",
  categoryId: "food",
  limitMinor: 200_000,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...overrides,
});

describe("totals", () => {
  it("adds income and expenses separately and nets them", () => {
    const result = totals([
      record({ type: "income", amountMinor: 500_000, categoryId: "salary" }),
      record({ amountMinor: 125_040 }),
      record({ amountMinor: 200_000, categoryId: "transport" }),
    ]);

    expect(result).toEqual({
      incomeMinor: 500_000,
      expenseMinor: 325_040,
      netMinor: 174_960,
    });
  });

  it("returns zeroes for an empty ledger", () => {
    expect(totals([])).toEqual({ incomeMinor: 0, expenseMinor: 0, netMinor: 0 });
  });
});

describe("totalsForMonth", () => {
  it("only counts records inside the requested month", () => {
    const result = totalsForMonth(
      [
        record({ amountMinor: 100_000, date: "2026-12-01" }),
        record({ amountMinor: 999_999, date: "2026-11-30" }),
      ],
      "2026-12",
    );

    expect(result.expenseMinor).toBe(100_000);
  });
});

describe("spendingByCategory", () => {
  it("groups expenses and reports their share of the month", () => {
    const result = spendingByCategory(
      [
        record({ amountMinor: 300_000, categoryId: "food" }),
        record({ amountMinor: 100_000, categoryId: "transport" }),
        record({ type: "income", amountMinor: 900_000, categoryId: "salary" }),
      ],
      "2026-12",
    );

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ categoryId: "food", amountMinor: 300_000, share: 0.75 });
    expect(result[1].share).toBeCloseTo(0.25);
  });

  it("returns nothing when the month has no expenses", () => {
    expect(spendingByCategory([], "2026-12")).toEqual([]);
  });
});

describe("spendingTrend", () => {
  it("returns six months ending at the selected month and counts only expenses", () => {
    expect(spendingTrend([
      record({ amountMinor: 20_000, date: "2026-12-02" }),
      record({ amountMinor: 9_000, date: "2026-12-03", type: "income" }),
      record({ amountMinor: 7_000, date: "2026-10-01" }),
    ], "2026-12")).toEqual([
      { month: "2026-07", amountMinor: 0 },
      { month: "2026-08", amountMinor: 0 },
      { month: "2026-09", amountMinor: 0 },
      { month: "2026-10", amountMinor: 7_000 },
      { month: "2026-11", amountMinor: 0 },
      { month: "2026-12", amountMinor: 20_000 },
    ]);
  });
});

describe("budgetProgress", () => {
  it("reports remaining money and a within state below 80 percent", () => {
    const [row] = budgetProgress([budget()], [record({ amountMinor: 100_000 })], "2026-12");

    expect(row.spentMinor).toBe(100_000);
    expect(row.remainingMinor).toBe(100_000);
    expect(row.percentUsed).toBe(50);
    expect(row.state).toBe("within");
  });

  it("marks budgets close at 80 percent and over at 100", () => {
    const [close] = budgetProgress([budget()], [record({ amountMinor: 170_000 })], "2026-12");
    expect(close.state).toBe("close");

    const [over] = budgetProgress([budget()], [record({ amountMinor: 250_000 })], "2026-12");
    expect(over.state).toBe("over");
    expect(over.remainingMinor).toBe(-50_000);
  });

  it("ignores income and other months when measuring spending", () => {
    const [row] = budgetProgress(
      [budget()],
      [
        record({ type: "income", amountMinor: 400_000, categoryId: "food" }),
        record({ amountMinor: 400_000, date: "2026-11-15" }),
        record({ amountMinor: 50_000 }),
      ],
      "2026-12",
    );

    expect(row.spentMinor).toBe(50_000);
  });

  it("counts expenses from every category against the single monthly limit", () => {
    const [row] = budgetProgress(
      [budget()],
      [record({ amountMinor: 50_000 }), record({ categoryId: "transport", amountMinor: 30_000 })],
      "2026-12",
    );
    expect(row.spentMinor).toBe(80_000);
  });

  it("ignores budgets belonging to another month", () => {
    expect(budgetProgress([budget({ month: "2026-11" })], [], "2026-12")).toEqual([]);
  });
});
