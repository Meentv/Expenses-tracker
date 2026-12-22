import { describe, expect, it } from "vitest";

import { budgetFormSchema, exportBundleSchema, transactionFormSchema } from "./schemas";

const validTransaction = {
  type: "expense" as const,
  title: "Market run",
  amount: "12,500.40",
  categoryId: "food",
  date: "2026-12-17",
  notes: "",
};

describe("transactionFormSchema", () => {
  it("accepts a complete transaction", () => {
    const result = transactionFormSchema.safeParse(validTransaction);
    expect(result.success).toBe(true);
  });

  it("requires a description", () => {
    const result = transactionFormSchema.safeParse({ ...validTransaction, title: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects zero and malformed amounts", () => {
    for (const amount of ["0", "-500", "twelve", "1.234"]) {
      expect(transactionFormSchema.safeParse({ ...validTransaction, amount }).success).toBe(false);
    }
  });

  it("rejects a category that does not match the type", () => {
    const result = transactionFormSchema.safeParse({
      ...validTransaction,
      categoryId: "salary",
      type: "expense",
    });

    expect(result.success).toBe(false);
  });

  it("rejects impossible dates", () => {
    expect(
      transactionFormSchema.safeParse({ ...validTransaction, date: "2026-02-31" }).success,
    ).toBe(false);
  });

  it("limits notes to 240 characters", () => {
    const result = transactionFormSchema.safeParse({
      ...validTransaction,
      notes: "x".repeat(241),
    });

    expect(result.success).toBe(false);
  });
});

describe("budgetFormSchema", () => {
  it("accepts one monthly amount without a category", () => {
    expect(budgetFormSchema.safeParse({ amount: "50000" }).success).toBe(true);
  });

  it("rejects an invalid amount", () => {
    expect(budgetFormSchema.safeParse({ amount: "0" }).success).toBe(false);
  });
});

describe("exportBundleSchema", () => {
  it("rejects a file that is not a version 1 backup", () => {
    expect(exportBundleSchema.safeParse({ version: 2 }).success).toBe(false);
  });

  it("rejects a backup with malformed records", () => {
    const result = exportBundleSchema.safeParse({
      version: 1,
      exportedAt: "2026-12-17T00:00:00.000Z",
      transactions: [{ id: "x" }],
      budgets: [],
      settings: { currency: "NGN", theme: "system" },
    });

    expect(result.success).toBe(false);
  });

  it("rejects duplicate record IDs before a restore", () => {
    const record = {
      id: "same", ownerId: "local-owner", type: "expense", title: "Meal", amountMinor: 100,
      currency: "NGN", categoryId: "food", date: "2026-12-17", notes: "", createdAt: "now", updatedAt: "now",
    };
    const result = exportBundleSchema.safeParse({
      version: 1,
      exportedAt: "2026-12-17T00:00:00.000Z",
      transactions: [record, record],
      budgets: [],
      settings: { currency: "NGN", theme: "system" },
    });
    expect(result.success).toBe(false);
  });
});
