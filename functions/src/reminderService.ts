export interface ReminderMessage {
  template: "monthly-spending-reminder";
  channel: "email";
  to: string;
  vars: { month: string };
  metadata: { userId: string; month: string };
  idempotencyKey: string;
}

export interface ReminderSender {
  send(message: ReminderMessage): Promise<{ id: string; status: string }>;
}

export async function deliverMonthlyReminder(
  sender: ReminderSender,
  input: { uid: string; email: string; month: string },
): Promise<{ id: string; status: string }> {
  if (!input.uid || !input.email || !/^\d{4}-\d{2}$/.test(input.month)) {
    throw new Error("A verified account and valid month are required.");
  }

  return sender.send({
    template: "monthly-spending-reminder",
    channel: "email",
    to: input.email,
    vars: { month: input.month },
    metadata: { userId: input.uid, month: input.month },
    idempotencyKey: `monthly-spending-reminder:${input.uid}:${input.month}`,
  });
}
