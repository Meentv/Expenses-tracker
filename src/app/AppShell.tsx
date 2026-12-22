import { useEffect } from "react";
import { Navigate, NavLink, Outlet } from "react-router-dom";

import { useSettings } from "../data/queries";
import { useAuth } from "./AuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Overview", end: true },
  { to: "/transactions", label: "Transactions", end: false },
  { to: "/budgets", label: "Budgets", end: false },
  { to: "/settings", label: "Settings", end: false },
];

function Wordmark() {
  return (
    <div>
      <p className="font-serif text-[19px] tracking-[0.14em] text-ink">MEENPOCKET</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-faint">Personal finance</p>
    </div>
  );
}

function navClass({ isActive }: { isActive: boolean }): string {
  return [
    "border-l-2 py-1.5 pl-3 text-sm transition-colors",
    isActive
      ? "border-primary font-medium text-ink"
      : "border-transparent text-muted hover:border-line-strong hover:text-ink",
  ].join(" ");
}

export function AppShell() {
  const auth = useAuth();
  const settings = useSettings();
  const preference = settings.data?.theme ?? "system";
  const currency = settings.data?.currency ?? "NGN";

  if (auth.configured && auth.loading) {
    return <p role="status" className="p-8 text-sm text-muted">Checking your account…</p>;
  }
  if (auth.configured && !auth.user) return <Navigate to="/account" replace />;
  if (auth.configured && !auth.user?.emailVerified) return <Navigate to="/account" replace />;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = () => {
      const dark = preference === "dark" || (preference === "system" && media.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
    };

    apply();
    if (preference !== "system") return;

    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preference]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-ink"
      >
        Skip to content
      </a>

      <aside className="hidden border-r border-line px-5 py-6 lg:flex lg:flex-col lg:gap-8">
        <Wordmark />

        <nav aria-label="Primary" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t border-line pt-4 text-xs text-muted">
          <p className="inline-flex items-center gap-2">
            <span className={`h-1.5 w-1.5 rounded-full ${auth.configured ? "bg-positive" : "bg-warning"}`} aria-hidden="true" />
            {auth.configured ? "Cloud account" : "Local mode"}
          </p>
          <p>{auth.configured ? auth.user?.email : "Records stay in this browser until Firebase is configured."}</p>
          {auth.configured && <button type="button" className="underline underline-offset-4" onClick={() => void auth.signOutUser()}>Sign out</button>}
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="border-b border-line px-4 py-3 lg:hidden">
          <Wordmark />
        </header>

        <nav
          aria-label="Primary"
          className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 lg:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${
                  isActive ? "bg-raised font-medium text-ink" : "text-muted"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <main
          id="main"
          className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10"
        >
          <Outlet />
        </main>

        <footer className="border-t border-line px-4 py-4 text-xs text-muted sm:px-6 lg:px-10">
          MEENPOCKET · Amounts shown in {currency} · {auth.configured ? "Private cloud account" : "Local browser data"}
        </footer>
      </div>
    </div>
  );
}
