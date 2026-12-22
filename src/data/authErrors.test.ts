import { describe, expect, it } from "vitest";

import { authErrorMessage } from "./authErrors";

describe("authErrorMessage", () => {
  it("shows a helpful message for an incorrect password", () => {
    expect(authErrorMessage({ code: "auth/invalid-credential" })).toMatch(/email or password/i);
  });

  it("does not expose provider error text", () => {
    expect(authErrorMessage({ code: "auth/network-request-failed", message: "secret detail" }))
      .not.toContain("secret detail");
  });

  it("explains Google sign-in domain setup errors", () => {
    expect(authErrorMessage({ code: "auth/unauthorized-domain" })).toMatch(/not approved/i);
  });
});
