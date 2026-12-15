export function totals(records) {
  return records.reduce((result, record) => {
    result[record.type] += record.amount;
    return result;
  }, { income: 0, expense: 0 });
}

export function balance(records) {
  const amounts = totals(records);
  return amounts.income - amounts.expense;
}

export function expensesByCategory(records) {
  const amounts = new Map();

  for (const record of records) {
    if (record.type !== "expense") continue;
    amounts.set(record.category, (amounts.get(record.category) || 0) + record.amount);
  }

  return [...amounts.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((first, second) => second.amount - first.amount);
}

export function expensesForMonth(records, month) {
  return records
    .filter((record) => record.type === "expense" && record.date.startsWith(month))
    .reduce((sum, record) => sum + record.amount, 0);
}

export function monthlyTotals(records, month) {
  const monthRecords = records.filter((record) => record.date.startsWith(month));
  return { ...totals(monthRecords), count: monthRecords.length };
}
