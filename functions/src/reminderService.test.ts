import { describe, expect, it, vi } from "vitest";

import { deliverMonthlyReminder, type ReminderSender } from "./reminderService.js";

describe("deliverMonthlyReminder", () => {
  it("sends only the fixed opted-in template inputs and uses a stable idempotency key", async () => {
    const send = vi.fn().mockResolvedValue({ id: "msg-1", status: "queued" });
    const sender: ReminderSender = { send };
    await deliverMonthlyReminder(sender, { uid: "user-1", email: "user@example.com", month: "2026-12" });

    expect(send).toHaveBeenCalledWith({
      template: "monthly-spending-reminder",
      channel: "email",
      to: "user@example.com",
      vars: { month: "2026-12" },
      metadata: { userId: "user-1", month: "2026-12" },
      idempotencyKey: "monthly-spending-reminder:user-1:2026-12",
    });
  });

  it("rejects an invalid month before asking the provider to send", async () => {
    const sender: ReminderSender = { send: vi.fn() };
    await expect(deliverMonthlyReminder(sender, { uid: "user-1", email: "user@example.com", month: "wrong" })).rejects.toThrow();
    expect(sender.send).not.toHaveBeenCalled();
  });
});
