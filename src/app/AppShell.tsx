import { useEffect } from "react";
import { NavLink, Outlet } from "react-router-dom";

import { useSettings } from "../data/queries";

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
  const settings = useSettings();
  const preference = settings.data?.theme ?? "system";
  const currency = settings.data?.currency ?? "NGN";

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
            <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
            Local mode
          </p>
          <p>Records stay in this browser. Sign-in and cloud sync arrive with Firebase.</p>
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
          MEENPOCKET · Amounts shown in {currency} · Data stored on this device
        </footer>
      </div>
    </div>
  );
}
