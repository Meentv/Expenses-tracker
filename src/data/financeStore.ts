import type {
  Budget,
  BudgetDraft,
  ExportBundle,
  Transaction,
  TransactionDraft,
  UserSettings,
} from "../domain/types";

/** Until sign-in exists, the app works on one local owner. Firebase will pass the real uid. */
export const LOCAL_OWNER_ID = "local-owner";

export class StoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StoreError";
  }
}

/**
 * Every read and write of financial data goes through this interface.
 * `localStore` implements it on this device today; a Firestore-backed
 * implementation can replace it without changing any component.
 */
export interface FinanceStore {
  listTransactions(ownerId: string): Promise<Transaction[]>;
  createTransaction(ownerId: string, draft: TransactionDraft): Promise<Transaction>;
  updateTransaction(ownerId: string, id: string, draft: TransactionDraft): Promise<Transaction>;
  deleteTransaction(ownerId: string, id: string): Promise<void>;

  listBudgets(ownerId: string): Promise<Budget[]>;
  saveBudget(ownerId: string, draft: BudgetDraft): Promise<Budget>;
  deleteBudget(ownerId: string, id: string): Promise<void>;

  readSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<UserSettings>;

  exportAll(ownerId: string): Promise<ExportBundle>;
  importAll(ownerId: string, bundle: ExportBundle): Promise<void>;
  clearAll(ownerId: string): Promise<void>;
}
