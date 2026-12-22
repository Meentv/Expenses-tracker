import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  setDoc,
  writeBatch,
  type Firestore,
  type QueryDocumentSnapshot,
  type WriteBatch,
} from "firebase/firestore";

import { firebaseAuth, firestore } from "../lib/firebase";
import { budgetSchema, exportBundleSchema, transactionSchema } from "../domain/schemas";
import type {
  Budget,
  BudgetDraft,
  ExportBundle,
  Transaction,
  UserSettings,
} from "../domain/types";
import { StoreError, type FinanceStore } from "./financeStore";
import { localStore } from "./localStore";

const DEFAULT_SETTINGS: UserSettings = { currency: "NGN", theme: "system", emailReminders: false };
const MAX_RECORDS = 5000;
const MAX_ATOMIC_IMPORT_WRITES = 450;

export function assertFirestoreOwner(requestedOwnerId: string, authenticatedUid: string | null): void {
  if (!authenticatedUid) throw new StoreError("Sign in before accessing cloud records.");
  if (requestedOwnerId !== authenticatedUid) {
    throw new StoreError("Cloud records can only be accessed by their owner.");
  }
}

function requireFirestore(): Firestore {
  if (!firestore || !firebaseAuth) throw new StoreError("Cloud storage is not configured yet.");
  return firestore;
}

function requireOwner(ownerId: string): Firestore {
  const db = requireFirestore();
  assertFirestoreOwner(ownerId, firebaseAuth?.currentUser?.uid ?? null);
  return db;
}

function transactionCollection(db: Firestore, ownerId: string) {
  return collection(db, "users", ownerId, "transactions");
}

function budgetCollection(db: Firestore, ownerId: string) {
  return collection(db, "users", ownerId, "budgets");
}

function documentId(record: { id: string }) {
  return record.id;
}

function checked<T>(schema: { parse(value: unknown): T }, value: unknown, label: string): T {
  try {
    return schema.parse(value);
  } catch {
    throw new StoreError(`A saved ${label} has an invalid format. Export support details before changing cloud data.`);
  }
}

export function parseFirestoreTransaction(id: string, data: unknown): Transaction {
  return checked(transactionSchema, { ...(data as Record<string, unknown>), id }, "transaction");
}

function parseFirestoreBudget(id: string, data: unknown): Budget {
  return checked(budgetSchema, { ...(data as Record<string, unknown>), id }, "budget");
}

function chunks<T>(items: T[], size = 450): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += size) result.push(items.slice(index, index + size));
  return result;
}

async function writeOperations(db: Firestore, operations: ((batch: WriteBatch) => void)[]) {
  for (const group of chunks(operations)) {
    const batch = writeBatch(db);
    group.forEach((operation) => operation(batch));
    await batch.commit();
  }
}

export const firestoreStore: FinanceStore = {
  async listTransactions(ownerId) {
    const db = requireOwner(ownerId);
    const records: Transaction[] = [];
    let lastDocument: QueryDocumentSnapshot | undefined;
    while (true) {
      const pageQuery = lastDocument
        ? query(transactionCollection(db, ownerId), orderBy("date", "desc"), startAfter(lastDocument), limit(500))
        : query(transactionCollection(db, ownerId), orderBy("date", "desc"), limit(500));
      const page = await getDocs(pageQuery);
      records.push(...page.docs.map((entry) => parseFirestoreTransaction(entry.id, entry.data())));
      if (records.length > MAX_RECORDS) throw new StoreError("This account has reached its record limit. Export a backup first.");
      lastDocument = page.docs.at(-1);
      if (page.size < 500) break;
    }
    return records;
  },

  async createTransaction(ownerId, draft) {
    const db = requireOwner(ownerId);
    const settings = await this.readSettings();
    const now = new Date().toISOString();
    const record: Transaction = {
      id: crypto.randomUUID(), ownerId, ...draft, title: draft.title.trim(), notes: draft.notes.trim(),
      currency: settings.currency, createdAt: now, updatedAt: now,
    };
    const parsed = parseFirestoreTransaction(record.id, record);
    const { id, ...data } = parsed;
    await setDoc(doc(transactionCollection(db, ownerId), id), data);
    return record;
  },

  async updateTransaction(ownerId, id, draft) {
    const db = requireOwner(ownerId);
    const reference = doc(transactionCollection(db, ownerId), id);
    const existing = await getDoc(reference);
    if (!existing.exists()) throw new StoreError("That transaction no longer exists.");
    const updated = parseFirestoreTransaction(id, {
      ...existing.data(), ...draft, title: draft.title.trim(), notes: draft.notes.trim(), updatedAt: new Date().toISOString(),
    });
    const { id: ignored, ...data } = updated;
    void ignored;
    await setDoc(reference, data);
    return updated;
  },

  async deleteTransaction(ownerId, id) {
    const db = requireOwner(ownerId);
    const reference = doc(transactionCollection(db, ownerId), id);
    if (!(await getDoc(reference)).exists()) throw new StoreError("That transaction no longer exists.");
    await deleteDoc(reference);
  },

  async listBudgets(ownerId) {
    const db = requireOwner(ownerId);
    const result = await getDocs(query(budgetCollection(db, ownerId), orderBy("month", "desc")));
    const grouped = new Map<string, Budget[]>();
    for (const entry of result.docs) {
      const budget = parseFirestoreBudget(entry.id, entry.data());
      grouped.set(budget.month, [...(grouped.get(budget.month) ?? []), budget]);
    }
    return [...grouped.entries()].map(([month, items]) => ({
      ...items[0], id: month, month, categoryId: undefined,
      limitMinor: items.reduce((sum, item) => sum + item.limitMinor, 0),
    }));
  },

  async saveBudget(ownerId, draft: BudgetDraft) {
    const db = requireOwner(ownerId);
    const id = draft.month;
    const reference = doc(budgetCollection(db, ownerId), id);
    const existing = await getDoc(reference);
    const allBudgets = await getDocs(budgetCollection(db, ownerId));
    const now = new Date().toISOString();
    const budget: Budget = {
      id, ownerId, ...draft,
      createdAt: existing.exists() ? String(existing.data().createdAt) : now,
      updatedAt: now,
    };
    const { id: ignored, ...data } = budget;
    void ignored;
    await setDoc(reference, data);
    const oldIds = allBudgets.docs.filter((entry) => entry.id !== id && entry.data().month === draft.month).map((entry) => entry.ref);
    await writeOperations(db, oldIds.map((ref) => (batch) => batch.delete(ref)));
    return budget;
  },

  async deleteBudget(ownerId, id) {
    const db = requireOwner(ownerId);
    const result = await getDocs(budgetCollection(db, ownerId));
    const matched = result.docs.filter((entry) => entry.id === id || entry.data().month === id);
    if (matched.length === 0) throw new StoreError("That budget no longer exists.");
    await writeOperations(db, matched.map((entry) => (batch) => batch.delete(entr