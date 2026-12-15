import test from "node:test";
import assert from "node:assert/strict";

import { amountToMinorUnits, validateTransaction } from "../js/data.js";
import { getExchangeRate } from "../js/api.js";
import { readBudgets } from "../js/storage.js";
import {
  balance,
  expensesByCategory,
  expensesForMonth,
  monthlyTotals,
  totals,
} from "../js/calculations.js";

const record = (overrides = {}) => ({
  id: "entry-1",
  title: "Groceries",
  amount: 1250400,
  type: "expense",
  category: "Food",
  date: "2026-12-02",
  notes: "",
  ...overrides,
});

test("converts naira to integer kobo", () => {
  assert.equal(amountToMinorUnits("12500.40"), 1250040);
});

test("rejects invalid or unsafe amounts", () => {
  for (const value of ["abc", "0", "-4", "999999999999999"]) {
    assert.throws(() => amountToMinorUnits(value));
  }
});

test("checks the required transaction fields", () => {
  assert.equal(validateTransaction(record()), "");
  assert.notEqual(validateTransaction(record({ title: "" })), "");
  assert.notEqual(validateTransaction(record({ date: "2026-02-31" })), "");
});

test("calculates income, expenses, and the balance", () => {
  const rows = [
    record({ amount: 40000000, type: "income", category: "Salary" }),
    record({ amount: 570000, category: "Food" }),
  ];

  assert.deepEqual(totals(rows), { income: 40000000, expense: 570000 });
  assert.equal(balance(rows), 39430000);
});

test("uses the selected month for totals and budget spending", () => {
  const rows = [
    record({ amount: 120000, date: "2026-12-03" }),
    record({ amount: 90000, date: "2026-11-03" }),
  ];

  assert.deepEqual(monthlyTotals(rows, "2026-12"), {
    income: 0,
    expense: 120000,
    count: 1,
  });
  assert.equal(expensesForMonth(rows, "2026-12"), 120000);
});

test("ranks expense categories by amount", () => {
  const rows = [
    record({ amount: 250000, category: "Food" }),
    record({ amount: 100000, category: "Transport" }),
    record({ amount: 150000, category: "Food" }),
  ];

  assert.deepEqual(expensesByCategory(rows), [
    { category: "Food", amount: 400000 },
    { category: "Transport", amount: 100000 },
  ]);
});

test("uses the NGN provider for exchange rates involving naira", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = url;
    return {
      ok: true,
      json: async () => ({
        result: "success",
        base_code: "EUR",
        rates: { NGN: 1700 },
        time_last_update_unix: 1796400000,
      }),
    };
  };

  try {
    const result = await getExchangeRate("EUR", "NGN");
    assert.equal(requestedUrl, "https://open.er-api.com/v6/latest/EUR");
    assert.equal(result.rate, 1700);
    assert.equal(result.source, "ExchangeRate-API");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("uses Frankfurter for other currency pairs", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = url;
    return {
      ok: true,
      json: async () => ({ date: "2026-12-07", base: "EUR", quote: "GBP", rate: 0.86 }),
    };
  };

  try {
    const result = await getExchangeRate("EUR", "GBP");
    assert.equal(requestedUrl, "https://api.frankfurter.dev/v2/rate/eur/gbp");
    assert.equal(result.rate, 0.86);
    assert.equal(result.source, "Frankfurter");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("ignores malformed monthly budgets in browser storage", () => {
  const originalStorage = globalThis.localStorage;
  const saved = {
    "2026-12": 100000,
    "2026-13": 50000,
    "2026-11": "20000",
    "2026-10": -1,
  };
  globalThis.localStorage = { getItem: () => JSON.stringify(saved) };

  try {
    assert.deepEqual(readBudgets(), { "2026-12": 100000 });
  } finally {
    if (originalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = originalStorage;
  }
});
