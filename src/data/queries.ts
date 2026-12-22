import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../app/AuthContext";
import type { BudgetDraft, ExportBundle, TransactionDraft, UserSettings } from "../domain/types";
import { LOCAL_OWNER_ID } from "./financeStore";
import { firestoreStore } from "./firestoreStore";
import { localStore } from "./localStore";

function useFinanceContext() {
  const auth = useAuth();
  return {
    ownerId: auth.configured ? auth.user?.uid ?? "" : LOCAL_OWNER_ID,
    store: auth.configured ? firestoreStore : localStore,
    enabled: !auth.configured || Boolean(auth.user?.emailVerified),
  };
}

export function useTransactions() {
  const { ownerId, store, enabled } = useFinanceContext();
  return useQuery({
    queryKey: ["transactions", ownerId],
    queryFn: () => store.listTransactions(ownerId),
    enabled,
  });
}

export function useBudgets() {
  const { ownerId, store, enabled } = useFinanceContext();
  return useQuery({
    queryKey: ["budgets", ownerId],
    queryFn: () => store.listBudgets(ownerId),
    enabled,
  });
}

export function useSettings() {
  const { ownerId, store, enabled } = useFinanceContext();
  return useQuery({
    queryKey: ["settings", ownerId],
    queryFn: () => store.readSettings(),
    enabled,
  });
}

export function useCreateTransaction() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: TransactionDraft) => store.createTransaction(ownerId, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transactions", ownerId] }),
  });
}

export function useUpdateTransaction() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: TransactionDraft }) =>
      store.updateTransaction(ownerId, id, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transactions", ownerId] }),
  });
}

export function useDeleteTransaction() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => store.deleteTransaction(ownerId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transactions", ownerId] }),
  });
}

export function useSaveBudget() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: BudgetDraft) => store.saveBudget(ownerId, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["budgets", ownerId] }),
  });
}

export function useDeleteBudget() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => store.deleteBudget(ownerId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["budgets", ownerId] }),
  });
}

export function useSaveSettings() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: UserSettings) => store.saveSettings(settings),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings", ownerId] }),
  });
}

export function useExportData() {
  const { ownerId, store } = useFinanceContext();
  return useMutation({
    mutationFn: () => store.exportAll(ownerId),
  });
}

export function useImportData() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bundle: ExportBundle) => store.importAll(ownerId, bundle),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useClearData() {
  const { ownerId, store } = useFinanceContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => store.clearAll(ownerId),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
