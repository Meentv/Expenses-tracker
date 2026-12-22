import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { SenderKit } from "@senderkit/sdk";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";

import { deliverMonthlyReminder, type ReminderSender } from "./reminderService.js";

if (getApps().length === 0) initializeApp();

const db = getFirestore();
const senderKitApiKey = defineSecret("SENDERKIT_API_KEY");

export const sendMonthlyReminder = onCall({ secrets: [senderKitApiKey], maxInstances: 5 }, async (request) => {
  const uid = request.auth?.uid;
  const email = request.auth?.token.email;
  const emailVerified = request.auth?.token.email_verified === true;
  if (!uid || typeof email !== "string") throw new HttpsError("unauthenticated", "Sign in to request a reminder.");
  if (!emailVerified) throw new HttpsError("failed-precondition", "Verify your email before requesting reminders.");

  const profile = await db.doc(`users/${uid}`).get();
  if (profile.data()?.emailReminders !== true) {
    throw new HttpsError("permission-denied", "Turn on email reminders in Settings first.");
  }
  const accountStatus = await db.doc(`account_status/${encodeURIComponent(uid)}`).get();
  if (accountStatus.data()?.disabled === true) {
    throw new HttpsError("permission-denied", "This account is disabled.");
  }

  const month = new Date().toISOString().slice(0, 7);
  const deliveryRef = db.doc(`notificationDeliveries/${encodeURIComponent(uid)}_${month}`);
  const claimed = await db.runTransaction(async (transaction) => {
    const previous = await transaction.get(deliveryRef);
    if (previous.exists && ["sending", "queued", "sent"].includes(String(previous.data()?.status))) return false;
    transaction.set(deliveryRef, {
      userId: uid,
      month,
      status: "sending",
      createdAt: previous.data()?.createdAt ?? FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return true;
  });
  if (!claimed) return { status: "already-requested" };

  const apiKey = senderKitApiKey.value();
  if (!apiKey) {
    await deliveryRef.set({ status: "failed", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    throw new HttpsError("failed-precondition", "Reminder delivery is not configured yet.");
  }

  try {
    const sender = new SenderKit({ apiKey, timeout: 10_000, maxRetries: 1 }) as unknown as ReminderSender;
    const result = await deliverMonthlyReminder(sender, { uid, email, month });
    await deliveryRef.set({ status: result.status, messageId: result.id, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    return { status: result.status };
  } catch {
    await deliveryRef.set({ status: "failed", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    throw new HttpsError("unavailable", "The reminder could not be sent. You can try again later.");
  }
});

export const setAccountAccess = onCall({ maxInstances: 3 }, async (request) => {
  if (!request.auth?.token.admin) throw new HttpsError("permission-denied", "Administrator access is required.");
  const input = request.data && typeof request.data === "object"
    ? request.data as { targetUid?: unknown; enabled?: unknown; reason?: unknown }
    : {};
  const targetUid = typeof input.targetUid === "string" ? input.targetUid.trim() : "";
  const reason = typeof input.reason === "string" ? input.reason.trim() : "";
  if (!targetUid || typeof input.enabled !== "boolean" || reason.length < 8 || reason.length > 200) {
    throw new HttpsError("invalid-argument", "Provide an account, access state and a reason between 8 and 200 characters.");
  }
  const accountAuth = getAuth();
  if (input.enabled) {
    await accountAuth.updateUser(targetUid, { disabled: false });
    await db.doc(`account_status/${encodeURIComponent(targetUid)}`).set({ disabled: false, updatedAt: FieldValue.serverTimestamp() });
  } else {
    await db.doc(`account_status/${encodeURIComponent(targetUid)}`).set({ disabled: true, updatedAt: FieldValue.serverTimestamp() });
    await accountAuth.updateUser(targetUid, { disabled: true });
    await accountAuth.revokeRefreshTokens(targetUid);
  }
  await db.collection("audit_logs").add({
    actorUid: request.auth.uid,
    action: input.enabled ? "account.enabled" : "account.disabled",
    targetUid,
    reason,
    at: FieldValue.serverTimestamp(),
  });
  return { updated: true };
});
