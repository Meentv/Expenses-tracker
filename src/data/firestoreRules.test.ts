import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";

let environment: RulesTestEnvironment;

const transaction = (ownerId: string, amountMinor = 125000) => ({
  ownerId,
  type: "expense",
  title: "Lunch",
  amountMinor,
  currency: "NGN",
  categoryId: "food",
  date: "2026-12-22",
  notes: "",
  createdAt: "2026-12-22T10:00:00.000Z",
  updatedAt: "2026-12-22T10:00:00.000Z",
});

describe("Firestore owner rules", () => {
  beforeAll(async () => {
    environment = await initializeTestEnvironment({
      projectId: "demo-meenpocket",
      firestore: {
        rules: readFileSync(new URL("../../firestore.rules", import.meta.url), "utf8"),
      },
    });
  });

  afterEach(async () => environment.clearFirestore());
  afterAll(async () => environment.cleanup());

  it("denies unauthenticated reads", async () => {
    const database = environment.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(database, "users/alice/transactions/tx-1")));
  });

  it("denies cross-account reads and writes", async () => {
    const database = environment.authenticatedContext("alice").firestore();
    await assertFails(getDoc(doc(database, "users/bob/transactions/tx-1")));
    await assertFails(setDoc(doc(database, "users/bob/transactions/tx-1"), transaction("bob")));
  });

  it("blocks data access when the server marks the account disabled", async () => {
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "account_status/alice"), { disabled: true });
    });
    const database = environment.authenticatedContext("alice").firestore();
    await assertFails(getDoc(doc(database, "users/alice/transactions/tx-1")));
  });

  it("allows owner writes with valid transaction fields and rejects fractional money", async () => {
    const database = environment.authenticatedContext("alice").firestore();
    const reference = doc(database, "users/alice/transactions/tx-1");
    await assertSucceeds(setDoc(reference, transaction("alice")));
    await assertSucceeds(getDoc(reference));
    await assertFails(setDoc(doc(database, "users/alice/transactions/tx-2"), transaction("alice", 12.5)));
    await assertSucceeds(deleteDoc(reference));
  });

  it("allows one overall budget per month and rejects document-month mismatch", async () => {
    const database = environment.authenticatedContext("alice").firestore();
    const valid = {
      ownerId: "alice", month: "2026-12", limitMinor: 500000,
      createdAt: "2026-12-22T10:00:00.000Z", updatedAt: "2026-12-22T10:00:00.000Z",
    };
    await assertSucceeds(setDoc(doc(database, "users/alice/budgets/2026-12"), valid));
    await assertFails(setDoc(doc(database, "users/alice/budgets/other"), valid));
  });

  it("does not let a user assign an admin field to their profile", async () => {
    const database = environment.authenticatedContext("alice").firestore();
    await assertFails(setDoc(doc(database, "users/alice"), {
      currency: "NGN", theme: "system", updatedAt: "2026-12-22T10:00:00.000Z", admin: true,
    }));
  });
});
