import { CATEGORIES, KEYS, validateTransaction } from "./data.js";

function readJSON(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    // Invalid or blocked browser storage should not stop the rest of the app.
    return fallback;
  }
}

function isMonth(value) {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function readTransactions() {
  const savedRecords = readJSON(KEYS.transactions, []);
  if (!Array.isArray(savedRecords)) return [];

  const seenIds = new Set();
  return savedRecords.filter((record) => {
    if (validateTransaction(record) || typeof record.id !== "string" || !record.id) {
      return false;
    }
    if (seenIds.has(record.id)) return false;
    seenIds.add(record.id);
    return true;
  });
}

export function saveTransactions(records) {
  localStorage.setItem(KEYS.transactions, JSON.stringify(records));
}

export function readBudgets() {
  const savedBudgets = readJSON(KEYS.budgets, {});
  if (!savedBudgets || typeof savedBudgets !== "object" || Array.isArray(savedBudgets)) {
    return {};
  }

  return Object.fromEntries(Object.entries(savedBudgets).filter(([month, amount]) =>
    isMonth(month) && Number.isSafeInteger(amount) && amount >= 0,
  ));
}

export function saveBudgets(budgets) {
  localStorage.setItem(KEYS.budgets, JSON.stringify(budgets));
}

export function validateBackup(backup) {
  const validShape = backup
    && backup.format === "pocketledger-backup-v1"
    && Array.isArray(backup.transactions)
    && backup.budgets
    && typeof backup.budgets === "object"
    && !Array.isArray(backup.budgets);
  if (!validShape) throw new Error("This file is not a valid PocketLedger backup.");

  const seenIds = new Set();
  for (const record of backup.transactions) {
    const problem = validateTransaction(record);
    const invalidId = !record || typeof record.id !== "string" || !record.id || seenIds.has(record.id);
    if (problem || invalidId || !CATEGORIES.includes(record.category)) {
      throw new Error("The backup contains a malformed or duplicate transaction.");
    }
    seenIds.add(record.id);
  }

  for (const [month, amount] of Object.entries(backup.budgets)) {
    if (!isMonth(month) || !Number.isSafeInteger(amount) || amount < 0) {
      throw new Error("The backup contains an invalid budget.");
    }
  }
  return backup;
}
