import { getApp, getApps, initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectFunctionsEmulator, getFunctions } from "firebase/functions";

import { resolveFirebaseConfig } from "./firebaseConfig";

const config = resolveFirebaseConfig(import.meta.env);
const usingEmulators = import.meta.env.VITE_USE_EMULATORS === "1";

export const firebaseReady = config !== null;
export const senderKitRemindersEnabled = import.meta.env.VITE_SENDERKIT_REMINDERS_ENABLED === "1";
export const firebaseApp = config
  ? getApps().length > 0
    ? getApp()
    : initializeApp(config)
  : null;
const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY?.trim();
export const firebaseAppCheck = firebaseApp && appCheckSiteKey && !usingEmulators
  ? initializeAppCheck(firebaseApp, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    })
  : null;
export const firebaseAuth = firebaseApp ? getAuth(firebaseApp) : null;
export const firestore = firebaseApp ? getFirestore(firebaseApp) : null;
export const firebaseFunctions = firebaseApp ? getFunctions(firebaseApp) : null;

if (usingEmulators && firebaseAuth && firestore) {
  connectAuthEmulator(firebaseAuth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(firestore, "127.0.0.1", 8080);
  if (firebaseFunctions) connectFunctionsEmulator(firebaseFunctions, "127.0.0.1", 5001);
}
