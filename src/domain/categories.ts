import type { TransactionType } from "./types";

export interface Category {
  id: string;
  label: string;
  kind: TransactionType | "both";
}

export const CATEGORIES: readonly Category[] = [
  { id: "food", label: "Food & groceries", kind: "expense" },
  { id: "transport", label: "Transport", kind: "expense" },
  { id: "housing", label: "Rent & housing", kind: "expense" },
  { id: "utilities", label: "Utilities", kind: "expense" },
  { id: "health", label: "Health", kind: "expense" },
  { id: "education", label: "Education", kind: "expense" },
  { id: "shopping", label: "Shopping", kind: "expense" },
  { id: "entertainment", label: "Entertainment", kind: "expense" },
  { id: "family", label: "Family & gifts", kind: "both" },
  { id: "salary", label: "Salary", kind: "income" },
  { id: "freelance", label: "Freelance & side work", kind: "income" },
  { id: "business", label: "Business income", kind: "income" },
  { id: "other", label: "Other", kind: "both" },
];

export function categoriesFor(type: TransactionType): Category[] {
  return CATEGORIES.filter((category) => category.kind === type || category.kind === "both");
}

export function categoryLabel(id: string): string {
  return CATEGORIES.find((category) => category.id === id)?.label ?? "Uncategorised";
}
