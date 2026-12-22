# How to explain MEENPOCKET

## Short project explanation

“MEENPOCKET is a responsive finance tracker. React displays the screens, TypeScript checks the data types, and Firebase can provide sign-in and cloud storage after a project is configured. The app saves money as whole minor units so totals avoid decimal rounding errors. It also works locally in one browser when Firebase is not configured.”

## Main folders

- `src/app`: navigation, page shell, and sign-in state.
- `src/features`: screens for overview, transactions, budgets, settings, accounts, and administration.
- `src/domain`: transaction types, validation schemas, dates, and money calculations. These functions can be tested without opening the website.
- `src/data`: local browser storage and the Firebase Firestore adapter. The app chooses the cloud adapter when Firebase is configured.
- `src/lib`: Firebase setup, CSV creation, and file downloads.
- `src/ui`: shared buttons, dialogs, panels, and messages.
- `functions/src`: server-side account access and opt-in reminder functions.
- `firestore.rules`: checks which signed-in account can read and change cloud records.

## Follow one transaction

1. A screen collects the description, amount, date, category, and type.
2. A Zod schema checks the form before saving.
3. `parseAmountToMinor` converts the entered amount to an integer such as kobo or cents.
4. The active finance store saves the record. The local store uses browser storage; the cloud store writes beneath the signed-in user’s Firestore path.
5. React Query refreshes the screen, and pure calculation functions update totals and charts.

## Why amounts use whole numbers

Computers cannot represent every decimal fraction exactly. Storing ₦12.34 as 1234 kobo keeps addition exact. The display formatter divides the integer by 100 only when it shows the amount.

## What happens with cloud accounts

Firebase is optional until the owner configures a project. Email and password sign-in, email verification, and password reset are supported. Firestore rules require the record owner’s UID and validate stored fields. A user can export a JSON backup or a formula-safe CSV file. Cloud backup restores are atomic and capped at 450 writes.

## Run and verify

Install dependencies with `npm install`, then start the app with `npm run dev`. Open the local address printed in the terminal. `npm test` runs the unit tests, and `npm run build` creates a production build. The README explains which Firebase settings are still needed.
