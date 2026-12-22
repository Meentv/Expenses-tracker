# Security and email reminders

## Email reminder boundary

`sendMonthlyReminder` is a Firebase callable function. It requires a verified signed-in email and `emailReminders: true` on that account. It accepts no recipient, template or content from the browser. The function selects the account email, uses the fixed `monthly-spending-reminder` template, and records only user ID, month, status and SenderKit message ID. It does not read transaction data.

SenderKit is installed only in the Functions package. Its current SDK package was confirmed in the npm registry as `@senderkit/sdk` 0.17.1 from `github.com/senderkit/senderkit-sdk`. Live SenderKit OpenAPI and docs were not reachable from this environment. No API key was configured and no message was sent. Create and verify the fixed template, add a test-mode `SENDERKIT_API_KEY` to Firebase Functions secrets, and check it in SenderKit before using the callable. Never store that key in `.env.local`, Vite variables, Git, or a client bundle.

Only after the secret and template are verified, enable the request button for a deployed frontend with `VITE_SENDERKIT_REMINDERS_ENABLED=1`. This flag changes visibility only; the callable still checks authentication, verified email and account consent.

The idempotency key is stable per user and month. A Firestore server-side delivery record prevents a second request after a queued or successful send. A failed send can be retried with the same SenderKit idempotency key.

## Firestore rules

The rules deny access by default, require the authenticated UID to match the owner path, validate money as positive integers, limit text sizes, pin budgets to one document per month, and reject client-written roles. Server-only account audit and message delivery paths are denied to clients.

These are prototype rules. Run the included emulator tests and inspect the real schema before using a production database. Emulator verification is currently blocked because the machine has Java 8 while the installed Firebase CLI requires Java 25.
