import { z } from "zod";

import { CATEGORIES } from "./categories";
import { parseAmountToMinor } from "./money";
import { isIsoDate } from "./periods";

const categoryIds = new Set(CATEGORIES.map((category) => category.id));

const amountField = z
  .string()
  .min(1, "Enter an amount.")
  .refine(
    (value) => parseAmountToMinor(value) !== null,
    "Enter an amount greater than zero, with at most two decimals.",
  );

export const transactionFormSchema = z
  .object({
    type: z.enum(["income", "expense"]),
    title: z
      .string()
      .trim()
      .min(1, "Enter a description.")
      .max(80, "Keep the description under 80 characters."),
    amount: amountField,
    categoryId: z.string().refine((value) => categoryIds.has(value), "Choose a category."),
    date: z.string().refine(isIsoDate, "Enter a valid date."),
    notes: z.string().max(240, "Keep notes under 240 characters."),
  })
  .refine(
    (value) => {
      const category = CATEGORIES.find((item) => item.id === value.categoryId);
      return category !== undefined && (category.kind === "both" || category.kind === value.type);
    },
    { path: ["categoryId"], message: "Choose a category that matches this type." },
  );

export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

export const budgetFormSchema = z.object({
  amount: amountField,
});

export type BudgetFormValues = z.infer<typeof budgetFormSchema>;

const currencySchema = z.enum(["NGN", "USD", "GBP", "EUR"]);
const themeSchema = z.enum(["light", "dark", "system"]);

export const transactionSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  type: z.enum(["income", "expense"]),
  title: z.string().min(1).max(80),
  amountMinor: z.number().int().positive(),
  currency: currencySchema,
  categoryId: z.string().min(1),
  date: z.string().refine(isIsoDate, "Invalid date"),
  notes: z.string().max(240),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const budgetSchema = z.object({
  id: z.string().min(1),
  ownerId: z.string().min(1),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  categoryId: z.string().min(1).optional(),
  limitMinor: z.number().int().positive(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

/** Shape of a backup file produced by Settings → Export. Import validates against this. */
export const exportBundleSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().min(1),
  transactions: z.array(transactionSchema),
  budgets: z.array(budgetSchema),
  settings: z.object({ currency: currencySchema, theme: themeSchema, emailReminders: z.boolean().optional() }),
}).superRefine((bundle, context) => {
  for (const [label, records, path] of [
    ["transaction", bundle.transactions, "transactions"],
    ["budget", bundle.budgets, "budgets"],
  ] as const) {
    const ids = new Set<string>();
    records.forEach((record, index) => {
      if (ids.has(record.id)) {
        context.addIssue({ code: "custom", path: [path, index, "id"], message: `Duplicate ${label} ID.` });
      }
      ids.add(record.id);
    });
  }
});
