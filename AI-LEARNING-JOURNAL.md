# AI learning journal — MEENPOCKET

## What I learned while building the project

- React components divide the interface into small screens and reusable controls.
- TypeScript makes the expected shape of transactions, budgets, and settings visible in code.
- Zod validates form input and imported backup files at runtime.
- Money is stored as whole kobo or cents because decimal floating-point values can round unexpectedly.
- A storage interface lets the app use browser storage locally and Firestore when Firebase is configured.
- Firestore rules must check the signed-in user and the fields being written; client-side checks alone are not access control.
- CSV data can be interpreted as a spreadsheet formula, so exported cells beginning with formula characters are escaped.
- Email delivery belongs in a server function so the SenderKit secret does not enter the browser bundle.

## What still needs real service setup

A Firebase project, email/password provider, Firestore database, App Check site key, and production domain have not been configured here. SenderKit sender verification, template setup, and secret have not been configured. Live sync, account administration, and email delivery therefore remain unverified.

## How I checked the code

I ran the frontend unit tests, TypeScript checks, production build, and reminder service tests. I reviewed the app at desktop and mobile viewport sizes. The Firestore emulator test suite could not start because this computer has Java 8 and the installed Firebase CLI requires Java 25.

## How to keep learning

Pick one small part of the project, trace the data from the screen to the domain function and storage adapter, then explain each step in your own words. Start with `src/domain/money.ts` or the transaction form before studying Firebase rules and Functions.
