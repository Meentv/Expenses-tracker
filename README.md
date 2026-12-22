# MEENPOCKET

MEENPOCKET is a personal ledger for recording income and expenses, checking the balance implied by those records, and reviewing monthly spending. Its product direction comes from a student project presentation. The presentation's audiences and benefits are hypotheses; no interviews have been completed, and its sample figures are not real user data.

## What the app does

- Records income and expenses with a date, category and optional note.
- Lets the user search, filter, edit and delete transactions.
- Calculates the **recorded balance** as recorded income minus recorded expenses. It is not a bank balance.
- Shows category totals and a six-month spending trend from saved records.
- Supports one overall budget for each month.
- Exports and imports a validated JSON backup and provides formula-safe CSV transaction export.
- Supports local browser mode when Firebase configuration is absent.
- Supports Firebase email/password accounts, email verification, password reset and owner-scoped Firestore after project settings are supplied.

All money values use integer minor units. A user never supplies an owner ID to select Firestore records; the current Firebase Authentication UID determines the path.

## Start in local mode

Requirements: Node.js 22 or newer.

```powershell
npm install
npm run dev
```

Local mode saves data in browser local storage. It does not encrypt or sync those records. Export a backup before clearing browser storage.

## Use Firebase emulators

Copy `.env.emulator.example` to `.env.local`, then start the Firebase emulators and Vite in separate terminals:

```powershell
npm run emulators
npm run dev
```

The environment example uses a demo project ID and fake keys. It must never be used as production configuration. Emulator rules tests require a compatible Java runtime; see [Firebase setup](docs/FIREBASE-INTEGRATION.md) for the current environment limitation.

## Commands

```powershell
npm test
npm run typecheck
npm run build
npm run test:rules
npm run test:functions
Set-Location functions; npm install; npm run typecheck; npm run build
```

## Main folders

```text
src/app/             app routes, Firebase auth context and layout
src/data/            FinanceStore, local storage, Firestore adapter and queries
src/domain/          money, dates, calculations, schemas and unit tests
src/features/        account, admin, overview, transactions, budgets and settings screens
src/lib/             Firebase initialization, CSV safety and file download helpers
functions/src/       trusted admin and opted-in SenderKit reminder functions
firestore.rules      owner checks and document validation
docs/                setup, security and product notes
```

## Before using a real Firebase project

No Firebase project is connected yet. Sign in to Firebase CLI, create/select a reviewed development project, choose a Firestore Standard location, enable Email/Password, set the public web config, run emulator security tests, then deploy rules and indexes to that project. Do not add service account keys or SenderKit secrets to Git or Vite variables. Provider, App Check, admin and deployment steps are described in [docs/FIREBASE-INTEGRATION.md](docs/FIREBASE-INTEGRATION.md) and [docs/SECURITY-AND-MESSAGING.md](docs/SECURITY-AND-MESSAGING.md).

## Design and product truth

The layout uses a ledger-like type hierarchy, generous space, one clear monthly limit, direct financial labels and responsive navigation. Charts show saved records only. Empty accounts do not display invented values. The presentation's sample figures and proposed success criteria are not presented as measured outcomes.
