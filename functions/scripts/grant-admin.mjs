import { applicationDefault, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const uid = process.argv[2];
if (!uid || process.argv[3] !== "--confirm-admin-claim") {
  throw new Error("Usage: npm run grant-admin -- <verified-user-uid> --confirm-admin-claim");
}
if (!process.env.GCLOUD_PROJECT && !process.env.FIREBASE_PROJECT_ID) {
  throw new Error("Set GCLOUD_PROJECT or FIREBASE_PROJECT_ID to the reviewed Firebase project.");
}

if (getApps().length === 0) initializeApp({ credential: applicationDefault() });
const auth = getAuth();
const user = await auth.getUser(uid);
if (!user.emailVerified) throw new Error("The selected account must have a verified email.");
if (user.customClaims?.admin === true) {
  process.stdout.write("This account already has the admin claim.\n");
} else {
  await auth.setCustomUserClaims(uid, { ...user.customClaims, admin: true });
  process.stdout.write("Admin claim assigned. Sign out and back in to refresh the ID token.\n");
}
