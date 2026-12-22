# MEENPOCKET presentation guide

## 1. Introduce the project

“MEENPOCKET helps a person record income and expenses, see their balance, plan a monthly spending limit, and review where their money goes. The layout adjusts to phone and desktop screens.”

## 2. Show the overview

Point out the balance and summary cards, the six-month spending trend, and the category breakdown. These values are calculated from saved records, not typed as fixed examples. The empty state appears when the ledger has no transactions.

## 3. Add a transaction

Open the transaction form and explain that the user chooses income or expense, enters an amount, and selects a matching category. Validation checks the values. Money is stored in whole minor units to avoid decimal arithmetic errors.

## 4. Explain monthly budgets

A budget is one cap for a month across expense categories. Progress is calculated from expenses recorded in that month. Old category budget records are combined when read or restored.

## 5. Explain storage and privacy

Without Firebase settings, records stay in this browser. With Firebase configured, email/password accounts can use Firestore under their own user ID. Firestore rules check ownership and valid fields. The user can export a JSON backup or CSV; CSV cells are escaped against spreadsheet formulas.

## 6. Explain service integrations

Firebase Authentication and Firestore are prepared but require the project owner’s Console configuration. Optional email reminders use a server function and a fixed SenderKit template. The SenderKit secret belongs in Firebase Functions secrets, never in browser code. The feature stays off until configured and enabled by the user.

## 7. End with honest validation status

The frontend unit tests, TypeScript checks, production build, and reminder service tests passed. Firestore emulator rules and live Firebase workflows still need verification after a Firebase project and supported Java runtime are available.

## Where to find code

- `src/domain` — types, validation, and calculations.
- `src/features` — page-specific interface and actions.
- `src/data` — local storage and Firestore persistence.
- `firestore.rules` — cloud data access rules.
- `functions/src` — server-only admin and email reminder functions.
