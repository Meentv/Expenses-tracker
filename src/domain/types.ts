export type TransactionType = "income" | "expense";

export type CurrencyCode = "NGN" | "USD" | "GBP" | "EUR";

export type ThemePreference = "light" | "dark" | "system";

/**
 * A transaction stores money as an integer number of minor units (kobo for NGN)
 * so totals never drift the way floating-point naira would.
 */
export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  title: string;
  amountMinor: number;
  currency: CurrencyCode;
  categoryId: string;
  /** Calendar date in YYYY-MM-DD, in the user's local day. */
  date: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  ownerId: string;
  /** Month the limit applies to, as YYYY-MM. */
  month: string;
  limitMinor: number;
  categoryId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  currency: CurrencyCode;
  theme: ThemePreference;
  emailReminders?: boolean;
}

export type TransactionDraft = Pick<
  Transaction,
  "type" | "title" | "amountMinor" | "categoryId" | "date" | "notes"
>;

export type BudgetDraft = Pick<Budget, "month" | "limitMinor">;

export interface ExportBundle {
  version: 1;
  exportedAt: string;
  transactions: Transaction[];
  budgets: Budget[];
  settings: UserSettings;
}
