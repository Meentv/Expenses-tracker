export const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Health",
  "Education",
  "Shopping",
  "Entertainment",
  "Salary",
  "Freelance",
  "Business",
  "Gift",
  "Other",
];

export const KEYS = {
  transactions: "pocketledger.transactions.v1",
  budgets: "pocketledger.budgets.v1",
  theme: "pocketledger.theme.v1",
};

export function amountToMinorUnits(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    throw new Error("Enter an amount greater than zero.");
  }

  const minorUnits = Math.round(number * 100);
  if (!Number.isSafeInteger(minorUnits)) {
    throw new Error("That amount is too large to store safely.");
  }
  return minorUnits;
}

export function validateTransaction(item) {
  if (!item || typeof item.title !== "string") {
    return "Enter a title between 1 and 80 characters.";
  }
  const title = item.title.trim();
  if (!title || title.length > 80) {
    return "Enter a title between 1 and 80 characters.";
  }

  if (!Number.isSafeInteger(item.amount) || item.amount <= 0) {
    return "Enter a valid positive amount in kobo.";
  }
  if (!["income", "expense"].includes(item.type)) {
    return "Choose income or expense.";
  }
  if (!CATEGORIES.includes(item.category)) {
    return "Choose a listed category.";
  }

  const validDate = typeof item.date === "string"
    && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    && !Number.isNaN(Date.parse(item.date + "T00:00:00Z"))
    && new Date(item.date + "T00:00:00Z").toISOString().slice(0, 10) === item.date;
  if (!validDate) return "Enter a valid date.";

  if (item.notes != null && (typeof item.notes !== "string" || item.notes.length > 240)) {
    return "Notes must be 240 characters or fewer.";
  }
  return "";
}
