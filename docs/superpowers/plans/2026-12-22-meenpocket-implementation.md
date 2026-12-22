# MEENPOCKET Core and Service Integrations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Continue `meenpocket-rebuild` into a secure, responsive MEENPOCKET ledger with Firebase authentication and owner-scoped Firestore, then prepare documented provider and release integrations.

**Architecture:** Keep React pages on the existing `FinanceStore` interface and add Firebase Auth plus a Firestore-backed adapter. Enforce owner and schema checks in Firestore rules; put trusted admin and opt-in notification work in Cloud Functions; keep secrets out of client code and Git.

**Tech Stack:** React, TypeScript, Vite, Firebase Auth, Cloud Firestore, Firebase Emulator Suite, Cloud Functions, SenderKit, Vercel.

**Spec:** `docs/superpowers/specs/2026-12-22-meenpocket-product-design.md`

## Global Constraints

- Work on `meenpocket-rebuild`; preserve `main`.
- Store amounts as integer minor units plus currency; derive totals from validated records.
- Label balance as “recorded balance,” the net of recorded transactions.
- Use one overall monthly budget per user and month.
- Never use illustrative presentation figures as real product data.
- Never commit Firebase Admin credentials, SenderKit credentials, or financial data.
- Send no live email or SMS before verifying domain, template, opt-in, and safe test destination.
- Preserve accessible responsive loading, empty, error, success, and confirmation states.
- Keep code comments only when they explain non-obvious behavior.

## Review Focus

- Logged-out and cross-account access must be denied (emulator rules tests).
- Invalid, fractional, oversized, stale, or duplicate imports must be rejected (schema/import tests).
- CSV formula values with whitespace/control prefixes must remain inert (export tests).
- Empty or partial data must not show invented totals or chart bars (component tests).
- Retried/offline writes must not silently duplicate records (adapter retry tests).

---

### Task 1: Branch checkout and Firebase foundation

**Files:** Repo configuration; create `firebase.json`, `.firebaserc.example`, `firestore.rules`, `firestore.indexes.json`, emulator scripts.

**Interfaces:** Firebase client reads public web configuration only; emulator, development, and production project selection stay distinct.

- [ ] Confirm GitHub `meenpocket-rebuild` head and materialize that exact branch locally, preserving `main`.
- [ ] Check Firebase CLI login and configure local Auth/Firestore emulators without linking a production project or billing.
- [ ] Add Firebase SDK, emulator scripts, and environment validation.
- [ ] Run existing typecheck and unit tests to record a baseline.

### Task 2: Owner-scoped Firestore adapter

**Files:** `src/domain/*`, `src/data/financeStore.ts`, new `src/data/firebase/*`, related tests.

**Interfaces:** Adapter implements existing `FinanceStore`; caller cannot pass a user ID; authenticated UID selects `users/{uid}/transactions` and `users/{uid}/budgets`.

- [ ] Add tests for owner scoping, integer minor-unit validation, pagination, CRUD, malformed stored documents, and permission failures.
- [ ] Implement validated Firestore CRUD with stable document IDs and safe retry behavior.
- [ ] Run unit tests and TypeScript checks.

### Task 3: Authentication and account states

**Files:** `src/app/*`, new auth modules, sign-in/register/reset/verify screens and tests.

**Interfaces:** Auth provider exposes current user, loading, sign-in, sign-up, sign-out, verification, and reset operations. Provider-specific operations stay unavailable until Firebase Console configuration is verified.

- [ ] Cover signed-out, loading, unverified, verified, reset, and error states in tests.
- [ ] Implement email/password flows and guarded routes with accessible forms.
- [ ] Clearly isolate any local demo mode from real accounts.
- [ ] Document Google, Apple, and phone setup; do not label them operational before verification.
- [ ] Run component/unit checks.

### Task 4: Firestore rules

**Files:** `firestore.rules`, `firestore.indexes.json`, emulator rules tests, `package.json` scripts.

**Interfaces:** User data is below authenticated UID; clients cannot write roles; admin metadata contains no transaction contents.

- [ ] Test unauthenticated denial, cross-user denial, owner CRUD, malformed/oversized fields, and role escalation.
- [ ] Implement deny-by-default owner and exact field/type/size checks.
- [ ] Run emulator rules tests and verify every access case.

### Task 5: Monthly budget and financial views

**Files:** Budget domain/calculation, dashboard and budget screens, chart components, tests.

**Interfaces:** One budget document per `{uid, YYYY-MM}`; spend sums that month’s expenses; remaining is limit minus spend and may be negative.

- [ ] Test no budget, no expenses, exact limit, over-limit, month boundaries, and income exclusion.
- [ ] Migrate category budgets to one overall monthly budget.
- [ ] Show six-month trend and directly labelled category spending from real records only, with accessible summary and honest empty state.
- [ ] Run domain/component checks at desktop and narrow widths.

### Task 6: Safe backup import/export

**Files:** Import/export modules, schemas, confirmation flow, tests.

**Interfaces:** Import validates version, count, IDs, dates, integer amounts, currency, duplicates, and ownership before writing; CSV neutralizes formulas after whitespace/control normalization.

- [ ] Test malformed JSON, duplicate IDs, unsafe CSV prefixes, and valid round-trip.
- [ ] Implement validated preview and explicit confirmation.
- [ ] Run import/export tests; invalid input must not overwrite saved data.

### Task 7: Trusted admin and SenderKit boundary

**Files:** Cloud Functions, secret configuration docs, minimal admin UI/API, function tests.

**Interfaces:** Claims are assigned by a private idempotent bootstrap command. SenderKit accepts authenticated opted-in recipients and fixed templates only.

- [ ] Verify current SenderKit contract before selecting SDK or endpoint shape.
- [ ] Test non-admin denial, audit metadata, consent revocation, duplicate suppression, and missing secrets.
- [ ] Add account status/config/audit-only administration with no financial document reads.
- [ ] Add a mocked notification boundary; send no live message.
- [ ] Document consent, secrets, and rollback.

### Task 8: App Check, hosting, and project guide

**Files:** Firebase/Vercel setup guide, environment examples, deployment config.

**Interfaces:** App Check starts in monitor mode and is enforced after provider/traffic verification. Production deploy waits for verified project configuration.

- [ ] Document project creation, Auth providers, App Check, emulators, indexes, Vercel variables, and billing choices.
- [ ] Ensure incomplete production config fails clearly.
- [ ] Build without sec