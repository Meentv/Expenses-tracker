# Firebase setup and current limits

The app has email/password Firebase Authentication, email verification and reset flows, an owner-scoped Firestore adapter, App Check client support, Cloud Functions, and prototype Firestore rules. Local development can use emulators without a real Firebase project.

No Firebase account is logged in from the current development environment. No production project, Firestore database, provider, App Check key, SenderKit secret, or deployment has been created or verified. Do not treat cloud mode as ready until the steps below are complete.

## Local emulators

Requirements: Node.js 22 or newer and a Firebase CLI compatible Java runtime. At the time this build was checked, the installed Java was 8 and the current Firebase CLI required Java 25, so emulator-backed rules tests could not run here.

1. Copy the emulator-only example into the ignored local environment file:

   ```powershell
   Copy-Item .env.emulator.example .env.local
   ```

2. Start Authentication, Firestore, and Functions emulators:

   ```powershell
   npm run emulators
   ```

3. In another terminal, start the Vite app:

   ```powershell
   npm run dev
   ```

The demo project ID and fake public keys in `.env.emulator.example` are for emulators only. Never copy those values into a production app.

## Create and connect a development project

First sign in to Firebase CLI yourself in a terminal that can open a browser:

```powershell
npx --yes firebase-tools@latest login
npx --yes firebase-tools@latest login:list
```

Choose a unique lowercase project ID, 6–30 characters. Create the project with `projects:create`, then register a Web app and copy its public settings into `.env.local`. Firebase web keys are public app identifiers; never place Admin credentials in `VITE_*` variables.

In Firebase Console, create the default Firestore database in the Standard edition and select its location before storing real data. The correct region is an account and product choice; it must be selected before deployment. Enable Email/Password in Authentication and add the production and preview domains to Authorized Domains. The current code does not enable Google, Apple, or phone sign-in; configure and verify each provider before adding a UI button. Phone authentication may require a paid Firebase plan and sends real SMS.

Run `npm run test:rules` against the emulator before deploying rules. Then use Firebase CLI to deploy only rules and indexes after reviewing the real project ID and Firestore database. Do not deploy sample rules to a project containing other applications.

## App Check

Register the web app in Firebase App Check and use reCAPTCHA v3. Put the site key in `VITE_FIREBASE_APP_CHECK_SITE_KEY`. Start in monitoring mode, inspect legitimate traffic, and only enforce after the application and production domains are verified. Emulator mode skips App Check.

App Check is an additional request signal. Authentication and the Firestore rules remain the access controls.

## Storage model

```text
users/{uid}                            currency, theme, emailReminders, updatedAt
users/{uid}/transactions/{transactionId}
users/{uid}/budgets/{YYYY-MM}
notificationDeliveries/{uid_month}     server-only delivery state and message ID
audit_logs/{logId}                     server-only account access changes
```

The Firestore adapter derives the signed-in UID and rejects caller-supplied owner IDs that do not match. It validates records as they are read, pages transaction reads in batches, and stores amounts as integer minor units plus a currency code. One monthly budget applies to all expense categories. When legacy category budgets are read or imported, their limits are combined for that month.

Import validates the complete backup, including unique record IDs, remaps local `local-owner` records to the current signed-in UID, and replaces cloud records in one atomic batch. The restore is limited to 450 writes so Firestore's batch limit is not reached. A backup from a different cloud account is rejected.

## Admin access

`setAccountAccess` requires an Admin SDK custom claim. It can enable or disable an account and writes actor, target, action and reason to a server-only audit record. It cannot browse transactions, notes, budgets or exports.

After the Firebase project and verified account exist, bootstrap one admin with the Google Cloud ADC credential flow and the explicit user ID:

```powershell
gcloud auth application-default login
$env:GCLOUD_PROJECT = "your-reviewed-project-id"
Set-Location functions
npm run grant-admin -- <verified-user-uid> --confirm-admin-claim
```

The script refuses an empty project or missing confirmation flag. Never grant the claim to an account before confirming its UID and email.

## Verification status

- Frontend typecheck and unit tests are run in the project.
- Firebase emulator rules tests are present but require the current Firebase CLI runtime; the available Java 8 runtime is too old for the installed CLI.
- Two-account cloud sync, provider setup, App Check enforcement, admin provisioning and production deployment remain unverified until a Firebase project is configured.
