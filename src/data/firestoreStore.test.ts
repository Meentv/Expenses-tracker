import { describe, expect, it } from "vitest";

import { assertFirestoreOwner, parseFirestoreTransaction } from "./firestoreStore";

describe("assertFirestoreOwner", () => {
  it("permits only the signed-in owner's path", () => {
    expect(() => assertFirestoreOwner("account-a", "account-a")).not.toThrow();
    expect(() => assertFirestoreOwner("account-a", "account-b")).toThrow(/owner/i);
    expect(() => assertFirestoreOwner("account-a", null)).toThrow(/sign in/i);
  });
});

describe("parseFirestoreTransaction", () => {
  it("rejects malformed cloud records instead of showing misleading money", () => {
    expect(() => parseFirestoreTransaction("tx-1", {
      ownerId: "account-a", type: "expense", title: "Lunch", amountMinor: 1.25,
      currency: "NGN", categoryId: "food", date: "2026-12-22", notes: "",
      createdAt: "2026-12-22T10:00:00.000Z", updatedAt: "2026-12-22T10:00:00.000Z",
    })).toThrow(/invalid format/i);
  });
});
