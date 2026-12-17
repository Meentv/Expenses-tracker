import { CATEGORIES } from "../domain/categories";
import { isIsoDate } from "../domain/periods";
import type {
  Budget,
  BudgetDraft,
  CurrencyCode,
  ThemePreference,
  Transaction,
  TransactionDraft,
  UserSettings,
} from "../domain/types";
import { StoreError, type FinanceStore } from "./financeStore";

const STORAGE_KEYS = {
  transactions: "meenpocket.transactions.v1",
  budgets: "meenpocket.budgets.v1",
  settings: "meenpocket.settings.v1",
} as const;

const DEFAULT_SETTINGS: UserSettings = { currency: "NGN", theme: "system" };
const MAX_RECORDS = 5000;
const CURRENCIES: CurrencyCode[] = ["NGN", "USD", "GBP", "EUR"];
const THEMES: ThemePreference[] = ["light", "dark", "system"];

function readList<T>(key: string): T[] {
  const raw = window.localStorage.getItem(key);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Stored value is not a list");
    return parsed as T[];
  } catch {
    // Never silently drop financial records: surface the problem instead.
    throw new StoreError(
      "Saved data on this device could not be read. Restore a backup in Settings, or clear the local data to start again.",
    );
  }
}

function writeList<T>(key: string, items: T[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    throw new StoreError("This browser could not save the change. Its storage may be full.");
  }
}

function writeValue<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new StoreError("This browser could not save the change. Its storage may be full.");
  }
}

function sortNewestFirst(records: Transaction[]): Transaction[] {
  return [...records].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

function assertTransactionDraft(draft: TransactionDraft): void {
  if (!Number.isSafeInteger(draft.amountMinor) || draft.amountMinor <= 0) {
    throw new StoreError("Enter an amount greater than zero.");
  }

  const title = draft.title.trim();
  if (!title || title.length > 80) {
    throw new StoreError("Enter a description under 80 characters.");
  }

  const category = CATEGORIES.find((item) => item.id === draft.categoryId);
  if (!category || (category.kind !== "both" && category.kind !== draft.type)) {
    throw new StoreError("Choose a category that matches this transaction type.");
  }

  if (!isIsoDate(draft.date)) {
    throw new StoreError("Enter a valid calendar date.");
  }

  if (draft.notes.length > 240) {
    throw new StoreError("Keep notes under 240 characters.");
  }
}

function assertBudgetDraft(draft: BudgetDraft): void {
  if (!/^\d{4}-\d{2}$/.test(draft.month)) {
    throw new StoreError("Choose a valid month.");
  }
  if (!CATEGORIES.some((category) => category.id === draft.categoryId)) {
    throw new StoreError("Choose a category for this budget.");
  }
  if (!Number.isSafeInteger(draft.limitMinor) || draft.limitMinor <= 0) {
    throw new StoreError("Enter a budget greater than zero.");
  }
}

export const localStore: FinanceStore = {
  async listTransactions(ownerId) {
    return sortNewestFirst(
      readList<Transaction>(STORAGE_KEYS.transactions).filter(
        (record) => record.ownerId === ownerId,
      ),
    );
  },

  async createTransaction(ownerId, draft) {
    assertTransactionDraft(draft);

    const records = readList<Transaction>(STORAGE_KEYS.transactions);
    if (records.length >= MAX_RECORDS) {
      throw new StoreError("This device has reached its record limit. Export a backup first.");
    }

    const settings = await localStore.readSettings();
    const now = new Date().toISOString();
    const record: Transaction = {
      id: crypto.randomUUID(),
      ownerId,
      type: draft.type,
      title: draft.title.trim(),
      amountMinor: draft.amountMinor,
      currency: settings.currency,
      categoryId: draft.categoryId,
      date: draft.date,
      notes: draft.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    writeList(STORAGE_KEYS.transactions, [...records, record]);
    return record;
  },

  async updateTransaction(ownerId, id, draft) {
    assertTransactionDraft(draft);

    const records = readList<Transaction>(STORAGE_KEYS.transactions);
    const index = records.findIndex((record) => record.id === id && record.ownerId === ownerId);
    if (index === -1) throw new StoreError("That transaction no longer exists.");

    const existing = records[index];
    const updated: Transaction = {
      ...existing,
      type: draft.type,
      title: draft.title.trim(),
      amountMinor: draft.amountMinor,
      categoryId: draft.categoryId,
      date: draft.date,
      notes: draft.notes.trim(),
      updatedAt: new Date().toISOString(),
    };

    records[index] = updated;
    writeList(STORAGE_KEYS.transactions, records);
    return updated;
  },

  async deleteTransaction(ownerId, id) {
    const records = readList<Transaction>(STORAGE_KEYS.transactions);
    const remaining = records.filter(
      (record) => !(record.id === id && record.ownerId === ownerId),
    );
    if (remaining.length === records.length) {
      throw new StoreError("That transaction no longer exists.");
    }
    writeList(STORAGE_KEYS.transactions, remaining);
  },

  async listBudgets(ownerId) {
    return readList<Budget>(STORAGE_KEYS.budgets)
      .filter((budget) => budget.ownerId === ownerId)
      .sort((a, b) => (a.month === b.month ? 0 : a.month < b.month ? 1 : -1));
  },

  async saveBudget(ownerId, draft) {
    assertBudgetDraft(draft);

    const budgets = readList<Budget>(STORAGE_KEYS.budgets);
    const now = new Date().toISOString();
    const index = budgets.findIndex(
      (budget) =>
        budget.ownerId === ownerId &&
        budget.month === draft.month &&
        budget.categoryId === draft.categoryId,
    );

    const saved: Budget = {
      id: index === -1 ? crypto.randomUUID() : budgets[index].id,
      ownerId,
      month: draft.month,
      categoryId: draft.categoryId,
      limitMinor: draft.limitMinor,
      createdAt: index === -1 ? now : budgets[index].createdAt,
      updatedAt: now,
    };

    if (index === -1) budgets.push(saved);
    else budgets[index] = saved;

    writeList(STORAGE_KEYS.budgets, budgets);
    return saved;
  },

  async deleteBudget(ownerId, id) {
    const budgets = readList<Budget>(STORAGE_KEYS.budgets);
    const remaining = budgets.filter(
      (budget) => !(budget.id === id && budget.ownerId === ownerId),
    );
    if (remaining.length === budgets.length) {
      throw new StoreError("That budget no longer exists.");
    }
    writeList(STORAGE_KEYS.budgets, remaining);
  },

  async readSettings() {
    const raw = window.localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;

    try {
      const parsed = JSON.parse(raw) as Partial<UserSettings>;
      return {
        currency: CURRENCIES.includes(parsed.currency as CurrencyCode)
          ? (parsed.currency as CurrencyCode)
          : DEFAULT_SETTINGS.currency,
        theme: THEMES.includes(parsed.theme as ThemePreference)
          ? (parsed.theme as ThemePreference)
          : DEFAULT_SETTINGS.theme,
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  async saveSettings(settings) {
    writeValue(STORAGE_KEYS.settings, settings);
    return settings;
  },

  async exportAll(ownerId) {
    const [transactions, budgets, settings] = await Promise.all([
      localStore.listTransactions(ownerId),
      localStore.listBudgets(ownerId),
      localStore.readSettings(),
    ]);

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
      budgets,
      settings,
    };
  },

  async importAll(ownerId, bundle) {
    const now = new Date().toISOString();

    // Records from a backup always belong to the person importing them.
    const transactions: Transaction[] = bundle.transactions.map((record) => ({
      ...record,
      ownerId,
      updatedAt: now,
    }));
    const budgets: Budget[] = bundle.budgets.map((budget) => ({
      ...budget,
      ownerId,
      updatedAt: now,
    }));

    writeList(STORAGE_KEYS.transactions, transactions);
    writeList(STORAGE_KEYS.budgets, budgets);
    await localStore.saveSettings(bundle.settings);
  },

  async clearAll(ownerId) {
    const transactions = readList<Transaction>(STORAGE_KEYS.transactions).filter(
      (record) => record.ownerId !== ownerId,
    );
    const budgets = readList<Budget>(STORAGE_KEYS.budgets).filter(
      (budget) => budget.ownerId !== ownerId,
    );

    writeList(STORAGE_KEYS.transactions, transactions);
    writeList(STORAGE_KEYS.budgets, budgets);
  },
};
