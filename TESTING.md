# Testing log — MEENPOCKET

This file records only checks completed in this workspace. Cloud tests require a configured Firebase project and are not claimed as passed.

## Automated checks

- `npm test` — 52 tests passed across 10 files.
- `npm run test:functions` — 2 reminder service tests passed.
- `npm run typecheck` — passed.
- `npm run build` — passed. Vite reports that the main JavaScript bundle is over 500 kB after minification.
- `functions: npm run typecheck` — passed.
- `functions: npm run build` — passed.
- `git diff --check` — passed; only Git line-ending notices appeared.

## Browser review

The local preview was opened at desktop and mobile viewport sizes. The empty state rendered without sample transactions and the layout remained usable at the checked widths. This was a visual layout review, not a full browser interaction test of every workflow.

## Not verified yet

- Firestore rules tests could not run: the installed Firebase CLI requires Java 25, while this computer has Java 8.
- Firebase sign-in, cross-device sync, App Check enforcement, and Functions require a real Firebase project and remain unverified.
- SenderKit requires a verified sender/template and a server secret. No email was sent.
- Admin account changes require deliberate Firebase Admin SDK setup and were not run.

## Run locally

```powershell
npm install
npm test
npm run typecheck
npm run build
```

Functions checks:

```powershell
Set-Location functions
npm install
npm run typecheck
npm run build
```

Firebase rules checks after installing Java 25 and configuring the emulator:

```powershell
Set-Location ..
npm run test:rules
```
