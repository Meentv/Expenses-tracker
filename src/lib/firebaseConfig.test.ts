import { describe, expect, it } from "vitest";

import { resolveFirebaseConfig } from "./firebaseConfig";

describe("resolveFirebaseConfig", () => {
  it("keeps local mode when the public Firebase settings are missing", () => {
    expect(resolveFirebaseConfig({})).toBeNull();
  });

  it("returns the complete public Firebase configuration", () => {
    expect(
      resolveFirebaseConfig({
        VITE_FIREBASE_API_KEY: "public-key",
        VITE_FIREBASE_AUTH_DOMAIN: "meenpocket.firebaseapp.com",
        VITE_FIREBASE_PROJECT_ID: "meenpocket-dev",
        VITE_FIREBASE_APP_ID: "app-id",
      }),
    ).toEqual({
      apiKey: "public-key",
      authDomain: "meenpocket.firebaseapp.com",
      projectId: "meenpocket-dev",
      appId: "app-id",
      storageBucket: undefined,
      messagingSenderId: undefined,
    });
  });
});
