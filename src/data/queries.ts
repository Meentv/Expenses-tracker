import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { BudgetDraft, ExportBundle, TransactionDraft, UserSettings } from "../domain/types";
import { LOCAL_OWNER_ID, type FinanceStore } from "./financeStore";
import { localStore } from "./localStore";

/**
 * Single swap point for the backend. Replacing `localStore` with a Firestore
 * implementation is the only change needed to move data into the cloud.
 */
const store: FinanceStore = localStore;

export const queryKeys = {
  transactions: ["transactions", LOCAL_OWNER_ID] as const,
  budgets: ["budgets", LOCAL_OWNER_ID] as const,
  settings: ["settings"] as const,
};

export function useTransactions() {
  return useQuery({
    queryKey: queryKeys.transactions,
    queryFn: () => store.listTransactions(LOCAL_OWNER_ID),
  });
}

export function useBudgets() {
  return useQuery({
    queryKey: queryKeys.budgets,
    queryFn: () => store.listBudgets(LOCAL_OWNER_ID),
  });
}

export function useSettings() {
  return useQuery({
    queryKey: queryKeys.settings,
    queryFn: () => store.readSettings(),
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: TransactionDraft) => store.createTransaction(LOCAL_OWNER_ID, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.transactions }),
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, draft }: { id: string; draft: TransactionDraft }) =>
      store.updateTransaction(LOCAL_OWNER_ID, id, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.transactions }),
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => store.deleteTransaction(LOCAL_OWNER_ID, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.transactions }),
  });
}

export function useSaveBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: BudgetDraft) => store.saveBudget(LOCAL_OWNER_ID, draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.budgets }),
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => store.deleteBudget(LOCAL_OWNER_ID, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.budgets }),
  });
}

export function useSaveSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (settings: UserSettings) => store.saveSettings(settings),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.settings }),
  });
}

export function useExportData() {
  return useMutation({
    mutationFn: () => store.exportAll(LOCAL_OWNER_ID),
  });
}

export function useImportData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bundle: ExportBundle) => store.importAll(LOCAL_OWNER_ID, bundle),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useClearData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => store.clearAll(LOCAL_OWNER_ID),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
