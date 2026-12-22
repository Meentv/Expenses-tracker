# MEENPOCKET implementation overview

The project is a responsive React and TypeScript personal finance tracker. It supports transaction entry and filtering, calculated summaries, monthly budgets, JSON backup and restore, CSV export, light/dark/system themes, and desktop/mobile layouts.

## Application structure

- `src/app` contains the router, shell, and authentication state.
- `src/features` contains the overview, transaction, budget, settings, account, and admin screens.
- `src/domain` contains types, validation, date helpers, and pure calculations.
- `src/data` contains the local and Firestore store implementations.
- `src/lib` contains Firebase initialization and export utilities.
- `functions` contains callable Firebase Functions for account access and opt-in reminders.
- `firestore.rules` protects user-owned settings, transactions, and budgets.

## Service configuration

The app runs in browser-local mode when Firebase environment values are missing. To enable cloud accounts, create a Firebase project, configure email/password sign-in, Firestore, Authorized Domains, and App Check. Follow `docs/FIREBASE-INTEGRATION.md` and `docs/SECURITY-AND-MESSAGING.md` before deploying rules or functions.

SenderKit delivery is disabled until the sender, fixed template, and server-side `SENDERKIT_API_KEY` secret are configured. The browser never receives that secret.

## Verification

Automated frontend tests, typecheck, and production build have passed in the local workspace. The standalone reminder service tests and Functions typecheck/build have passed. Firestore emulator security tests and live Firebase behavior remain unverified because no Firebase project is configured and the available Java runtime is below the Firebase CLI requirement. See `TESTING.md` for commands and exact status.
