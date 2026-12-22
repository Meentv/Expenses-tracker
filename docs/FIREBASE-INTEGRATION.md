# Firebase setup for the existing MEENPOCKET project

The app uses Firebase project `meenpocket`, web app `1:1061412279371:web:c0eb9987c3bca0d39469ce`, Email/Password Authentication, Google popup sign-in, email verification and reset flows, an owner-scoped Firestore adapter, App Check client support, Cloud Functions, and prototype Firestore rules.

The Firebase web app values are prefilled in `.env.example`. Copy it to `.env.local` to connect the local app. Providers, Firestore database, App Check key, SenderKit secret, and deployment must still be confirmed in Firebase Console before treating cloud mode as ready.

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

## Connect and enable the existing project

First sign in to Firebase CLI yourself in a terminal that can open a browser:

```powershell
npx --yes firebase-tools@latest login
npx --yes firebase-tools@latest login:list
```

Do not create another project. Select `meenpocket`, then run `npx --yes firebase-tools@latest use meenpocket` from the project folder after CLI login. Copy `.env.example` to `.env.local`; it contains the existing Web app configuration. Firebase web keys are public app identifiers; never place Admin credentials in `VITE_*` variables.

In Firebase Console → Authentication → Sign-in method, enable Email/Password and Google. Choose a support email for Google, then under Authentication → Settings → Authorized domains add `localhost` and the production domain. In Project settings → Your apps, confirm that Web app ID `1:1061412279371:web:c0eb9987c3bca0d39469ce` belongs to this project.

Before deploying rules, run `npx --yes firebase-tools@latest firestore:databases:list --project meenpocket` and inspect the existing database with `firestore:databases:get`. If a database already exists, confirm it is the intended Standard edition database. If none exists, choose the database location in Console before creation; location cannot be changed later. Avoid creating or deploying a database until the intended instance and location are confirmed.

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
