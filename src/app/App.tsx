import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";

import { AuthProvider } from "./AuthContext";
import { AccountPage } from "../features/account/AccountPage";
import { AdminPage } from "../features/admin/AdminPage";
import { BudgetsPage } from "../features/budgets/BudgetsPage";
import { OverviewPage } from "../features/overview/OverviewPage";
import { SettingsPage } from "../features/settings/SettingsPage";
import { TransactionsPage } from "../features/transactions/TransactionsPage";
import { ToastProvider } from "../ui/Toast";
import { AppShell } from "./AppShell";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});

function NotFoundPage() {
  return (
    <div className="space-y-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-faint">Not found</p>
      <h1 className="text-3xl">This page does not exist</h1>
      <p className="text-sm text-muted">
        The address you opened is not part of MEENPOCKET.{" "}
        <Link to="/" className="text-ink underline decoration-line-strong underline-offset-4">
          Return to the overview
        </Link>
        .
      </p>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/account" element={<AccountPage />} />
              <Route element={<AppShell />}>
                <Route index element={<OverviewPage />} />
                <Route path="transactions" element={<TransactionsPage />} />
                <Route path="budgets" element={<BudgetsPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="admin" element={<AdminPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
