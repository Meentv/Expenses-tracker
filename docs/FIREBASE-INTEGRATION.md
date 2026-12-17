# Firebase integration guide (next stage)

This document is the contract for adding Firebase without disturbing the product code. It is
written for whoever implements the backend — including an assistant — and for the person who has
to explain it.

Nothing in this file is implemented yet. Do not mark any item complete until it has been verified
against the emulator **and** the real project.

## 1. The one seam that matters

All financial data access goes through `FinanceStore` (`src/data/financeStore.ts`):

```ts
listTransactions(ownerId)      createTransaction(ownerId, draft)
updateTransaction(ownerId, id, draft)   deleteTransaction(ownerId, id)
listBudgets(ownerId)           saveBudget(ownerId, draft)      deleteBudget(ownerId, id)
readSettings()                 saveSettings(settings)
exportAll(ownerId)             importAll(ownerId, bundle)      clearAll(ownerId)
```

`src/data/localStore.ts` implements it on `localStorage`. To move to Firestore:

1. Add `src/data/firebase.ts` that initialises the app from `import.meta.env.VITE_FIREBASE_*`.
2. Add `src/data/firestoreStore.ts` implementing the same interface with the Admin-free web SDK.
3. Swap the one line in `src/data/queries.ts`:

   ```ts
   const store: FinanceStore = localStore;   // → firestoreStore
   ```

4. Pass the signed-in `uid` as `ownerId` instead of `LOCAL_OWNER_ID`.

Components, hooks and tests do not change. If an implementation requires editing a page
component to make data work, the seam has been broken — fix the store instead.

## 2. Data model to create in Firestore

Use per-user documents so a security rule is a path check rather than a filter:

```
users/{uid}                          profile: displayName, createdAt, settings{currency, theme}
users/{uid}/transactions/{txId}      ownerId, type, title, amountMinor, currency,
                                     categoryId, date, notes, createdAt, updatedAt
users/{uid}/budgets/{budgetId}       ownerId, month, categoryId, limitMinor, timestamps
audit_logs/{logId}                   actorUid, action, target, at (admin actions only)
```

- `ownerId` is still written, even though the path implies it, so exports and admin tooling can
  verify ownership independently of the path.
- Store `amountMinor` as a **number** (integer kobo). Never store formatted strings.
- Timestamps: keep ISO strings for parity with the current model, or move to `serverTimestamp()`
  and update the TypeScript types in one place. Do not mix both in one collection.
- Indexes needed: `transactions` by `date desc` (and `type`/`categoryId` if those filters move
  server-side); `budgets` by `month` + `categoryId`. Commit them in `firestore.indexes.json`.
- Budget documents must be unique per `month` + `categoryId`; use a deterministic document id
  (`${month}_${categoryId}`) so `saveBudget` stays an upsert, exactly as it is locally.

## 3. Security rules (minimum, test before trusting)

```
match /users/{uid}/{document=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

Plus, for every write:

- Validate field types and allowed values (`type in ['income','expense']`,
  `amountMinor is int && amountMinor > 0`, `date` matches `^\d{4}-\d{2}-\d{2}$`).
- Reject unknown fields and oversized strings (title ≤ 80, notes ≤ 240).
- Deny client writes to any field that grants a role. Custom claims are set only by a trusted
  process; a normal user must never be able to write `admin`.
- Deny deletes of `audit_logs` from clients.

Write rules tests with `@firebase/rules-unit-testing` covering: unauthenticated read/write,
cross-user read/write, privilege escalation, malformed documents, and valid documents.

## 4. Authentication

Providers, in the order they should be enabled and verified:

1. Email + password (registration, verification email, password reset, session persistence).
2. Google.
3. Phone (reCAPTCHA, authorised domains, SMS quotas; requires the Blaze plan in production).
4. Apple (requires a paid Apple Developer account; if that is unavailable, leave it documented
   as not enabled rather than pretending).

Rules for the implementation:

- Passwords are handled only by Firebase Authentication. Never store, log, or transmit them
  through application code.
- Add an `AuthProvider` and protected routes; the app shell currently assumes a local owner, so
  the shell needs a signed-out state and a sign-in route.
- Map Firebase error codes to plain messages (wrong password, too many attempts, unverified
  email).
- Account deletion must delete the user's Firestore data first, then the Auth user, and record
  the action.

## 5. Administrator

- Assign the `admin` custom claim with the Admin SDK from a one-off bootstrap script that reads
  `ADMIN_EMAIL` / `ADMIN_PASSWORD` from the operator's own environment, is idempotent, and
  refuses to run if an admin already exists. Delete or disable the script after setup.
- No public admin registration route. No administrator credentials in the repository, in the
  environment Git repository, or in the client bundle.
- Admins must not automatically read private financial records. Any support access needs an
  explicit, time-boxed, audited action — log it in `audit_logs` with actor, target and reason.
- Keep the admin area separate from the user app, with its own route guard that checks the claim
  server-side as well as in the UI.

## 6. App Check and abuse limits

- Register reCAPTCHA v3 for the web app, test with a debug token, monitor, then enforce.
- App Check is an additional layer: it does not replace Authentication or security rules.
- Rate-limit sensitive callables (admin actions, exports) in Cloud Functions.
- Keep all secrets in the platform secret store; only the public web config belongs in the
  client, and even that must come from environment variables, never hardcoded.

## 7. Settings and currency

`readSettings`/`saveSettings` currently live in `localStorage`. Move them to
`users/{uid}` and keep the same shape. Currency remains a display preference — no conversion
is performed anywhere, and the UI already says so.

## 8. Emulator-first workflow

1. `firebase init emulators` for Auth, Firestore and Functions.
2. Point the client at the emulators when `VITE_USE_EMULATORS=1`.
3. Develop and run rules tests against the emulator.
4. Only then create the real project, enable providers, deploy rules and indexes, and repeat the
   manual verification in the real environment.

## 9. Definition of done for this stage

- The same interface, no page-component changes.
- Rules tests pass, including the cross-user and privilege-escalation cases.
- A second account cannot read or write the first account's records — demonstrated, not assumed.
- Sign-in, sign-out, verification, reset and account deletion all work in the real project.
- Admin claim provisioning verified; no credentials anywhere in git.
- README, this file and the environment setup notes updated to describe what is actually true.
