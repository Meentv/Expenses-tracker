# MEENPOCKET product rebuild design

Date: 2026-12-22  
Status: Approved for implementation on 2026-12-22; initial implementation is in `meenpocket-rebuild`.

## Intent

Build MEENPOCKET into a private, usable finance tracker that helps Nigerian users record small everyday transactions, see the balance implied by their records, and understand monthly spending. The academic presentation is the requirements source. Its user research is still proposed, so the product must not present its observations or hypothesis as validated research.

## What the presentation establishes

- Five observed problems: small purchases are forgotten, records are scattered, manual totals take effort, the recorded balance is unclear, and spending patterns are hard to see.
- Intended users: students, young professionals, salaried workers, and people with irregular income. These are proposed audiences, not interview findings.
- A proposed workflow: record, organise, monitor, understand, and review.
- Core features: income and expense entry, category and date, notes, edit/delete, search/filter, automatic balance and totals, monthly category summaries, a spending trend, and a monthly budget.
- Success measures are proposed, not met: correct arithmetic, quick record correction, unaided task completion, and users explaining their spending after use.
- No interviews or questionnaire have been conducted. The deck labels its UI figures as illustrative sample data.

## Requirements traceability

| Presentation evidence | Product response | Acceptance evidence |
| --- | --- | --- |
| Slide 4: frequent small expenses are forgotten | A short transaction form with amount, type, category, date, and optional note | Task session measures whether a participant can record an everyday purchase unaided |
| Slide 4: records are scattered | One searchable transaction history with CSV and JSON export | Search and export workflows work; imported backup is validated |
| Slide 4: manual arithmetic is tiring | Central calculation functions using integer minor units | Unit tests compare totals and balance with hand calculations |
| Slide 4: the real recorded balance is unclear | Overview labels the value as the net of recorded transactions | A participant can find the recorded balance; no claim is made that it equals a bank balance |
| Slide 4: patterns stay hidden | Month totals and category spending, shown only from saved records | Figures reconcile with the transaction list; empty data shows an honest empty state |
| Slide 8/9: one monthly spending limit | One overall budget for a selected month in the first release | Spent, remaining, and over-limit states reconcile with that month’s expenses |
| Slides 6/7/14: research and hypothesis are pending | Treat the listed audiences and benefits as assumptions to validate | Demo and documentation label the hypothesis as untested until sessions are completed |
| Slide 15: local-only storage and no sync are current limits | Authenticated cloud storage and cross-device access | Two authenticated browser sessions read the same owner data; cross-user reads are denied |

## Approaches

1. **Continue meenpocket-rebuild (recommended and selected by the directive).** It already has a React/TypeScript/Vite foundation, domain tests, reusable screens, a FinanceStore seam, and a local data adapter. Add the backend through that seam, keep main intact, and update the current branch in reviewable steps.
2. Create another rebuild branch and scaffold the same React product again. This duplicates the existing branch and risks losing its tested domain and UI work.
3. Replace main directly. This conflicts with the directive to preserve the original branch and history.

The GitHub repository is Meentv/Expenses-tracker; main is still the default branch. The meenpocket-rebuild branch already exists and is based on main. Its newest commit is 0de356a (“Rebuild app as typed React project with FinanceStore integration”).

## Goals

- Complete the presentation’s core manual-ledger workflow.
- Add real authentication and owner-scoped Firestore persistence.
- Keep financial arithmetic exact and validate data at the UI and database boundaries.
- Keep mobile and keyboard access central to each screen.
- Make each feature explainable in the project guide and demonstrable with real test steps.
- Preserve a safe JSON import path for users moving from the local version.

## Non-goals for the first core release

- Bank connections or automatic transaction imports.
- Financial advice, generated statistics, or AI features.
- Goals, recurring transactions, and extra reports before user feedback supports them.
- Using sample transaction data in real accounts.
- Administrator access to private transaction amounts, notes, budgets, or exports.

## Product and design direction

Use MEENPOCKET as the product name. The rebuild branch already uses it; the older Desktop copy still says PocketLedger. Treat the slide mockup numbers as illustrative only.

Keep the existing rebuild’s paper-and-ink visual direction: restrained colours, serif headings, thin rules, compact corner radii, and a clear ledger-like hierarchy. Preserve varied section sizes and useful whitespace. Avoid decorative gradients, repeated equal-size cards, and decorative chart marks. Show loading, empty, error, success, and confirmation states. On mobile, keep the current month, recorded balance, and primary transaction action easy to reach.

For financial charts, the analytical jobs are time change and category composition. Use a six-month spending view and directly labelled category bars from saved transactions. Keep the total and period visible without hover; provide a screen-reader summary; show no bars or values when the user has no records.

## Proposed architecture

- **Web app:** the existing React, TypeScript, Vite, React Router, React Hook Form, Zod, and TanStack Query setup on meenpocket-rebuild.
- **Authentication:** Firebase Authentication for email/password, verification, password reset, phone, Google, and Apple. The last three providers need real Firebase Console configuration and provider-specific verification before they can be called operational.
- **Database:** Cloud Firestore. Keep the page components on the existing FinanceStore interface and add an authenticated Firestore adapter. Do not let a caller choose another user’s owner ID.
- **Data model:** users/{uid} for profile/settings; users/{uid}/transactions/{transactionId}; and users/{uid}/budgets/{budgetId}. Store money as integer minor units plus currency code. Use consistent date and timestamp fields. Start with one overall budget per user/month; the current branch’s per-category budgets exceed what the slides establish.
- **Rules:** deny by default, require request.auth.uid to match the path, validate allowed fields and types, and reject client-written admin roles. Add emulator tests for unauthenticated access, cross-user access, malformed writes, and permitted owner ope