# MEENPOCKET

A personal financial management app for Nigerian households: record income and expenses, set
monthly limits per category, and see where the month actually went.

This repository is being rebuilt from a single-file vanilla-JavaScript assignment into a
typed, tested product. This branch (`meenpocket-rebuild`) contains the new foundation and the
core ledger workflows. Firebase is the planned backend and is **not connected yet** — see
[What is not built yet](#what-is-not-built-yet).

## What works today

- **Overview** — net position, income and spending for any month, budget status, spending by
  category, and the month's latest records. Every figure is calculated from your ledger.
- **Transactions** — record income or expenses, edit, delete (with confirmation), search across
  descriptions, notes and categories, filter by type, category and date range, and sort.
- **Budgets** — a monthly limit per spending category, measured against recorded expenses, with
  within / close / over states and a remaining amount.
- **Settings** — light, dark or system appearance; display currency; JSON export; validated JSON
  import; and clearing local records.
- **Accessibility** — labelled fields, visible focus, native dialog focus trapping, table
  captions, and status messages announced through a live region.
- **Responsive layout** — a rail on desktop, a top navigation on tablet and mobile.

Money is stored as integer minor units (kobo) and only formatted at the edge, so totals never
drift the way floating-point naira do.

## Run it locally

Requirements: Node.js 22 or newer.

```sh
npm install
npm run dev          # http://localhost:3000
```

Other commands:

```sh
npm test             # Vitest: domain rules (money, dates, calculations, filters, schemas)
npm run typecheck    # tsc --noEmit
npm run build        # type check, then production build into dist/
```

## Project structure

```
src/
  app/          App shell, router and providers
  features/     One folder per product area (overview, transactions, budgets, settings)
  domain/       Pure business rules: money, periods, calculations, filters, validation schemas
  data/         FinanceStore interface, the local implementation, and TanStack Query hooks
  ui/           Shared primitives: Button, Panel, Field, Dialog, EmptyState, Toast
  lib/          Small helpers (file download)
  styles/       Design tokens and base styles (Tailwind v4)
```

Rules that keep it maintainable:

- `domain/` has no React and no storage. It is pure and unit tested.
- Components never touch browser storage directly; they call hooks in `data/queries.ts`.
- All financial reads and writes go through the `FinanceStore` interface in
  `src/data/financeStore.ts`. Today `localStore` implements it; a Firestore implementation can
  replace it without changing a single component.

## Data model

| Record | Key fields |
| --- | --- |
| Transaction | `ownerId`, `type` (`income`/`expense`), `title`, `amountMinor`, `currency`, `categoryId`, `date` (`YYYY-MM-DD`), `notes`, timestamps |
| Budget | `ownerId`, `month` (`YYYY-MM`), `categoryId`, `limitMinor`, timestamps |
| Settings | `currency`, `theme` |

Every record carries `ownerId` from the first day, so ownership survives the move to Firestore
where the owner becomes the signed-in uid.

## Privacy and limits of this build

- Records live in this browser's `localStorage` under `meenpocket.*.v1` keys.
- They are **not** encrypted, not synced, and not recoverable if the browser's storage is cleared
  without an export. Settings → Export JSON creates the only copy that leaves the device.
- There is no account, no password, and no server. Nothing here claims otherwise: the app labels
  itself "Local mode" and Settings explains that cloud sync is not connected.
- Importing a backup replaces every record on the device; the file is validated against a schema
  before anything is written, and records are re-owned to the current user.

## What is not built yet

- Firebase Authentication (email, Google, phone, Apple), Firestore sync, Cloud Functions, App
  Check, and the administrator area.
- Cross-device access, recurring transactions, financial goals, reports/charts, notifications,
  and Playwright end-to-end tests.
- A Vercel deployment. No `vercel.json` or deployment configuration exists in this repository
  yet, so there is no production URL to point at.

[docs/FIREBASE-INTEGRATION.md](docs/FIREBASE-INTEGRATION.md) describes exactly where Firebase
plugs in and what has to be true before any of it is called done.

## Archived documentation

`IMPLEMENTATION-PLAN.md`, `PRESENTATION-GUIDE.md`, `HOW-TO-EXPLAIN.md`, `AI-LEARNING-JOURNAL.md`
and `TESTING.md` document the earlier vanilla-JavaScript assignment version. They are kept for
history and do not describe this build. Their claims — including a "46 logic checks" figure —
refer to the previous code.
