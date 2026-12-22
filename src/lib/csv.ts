import type { Transaction } from "../domain/types";

const leadingIgnorable = /^[\s\u0000-\u001f\u007f-\u009f\ufeff\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069]*/u;

export function csvCell(value: string | number): string {
  const text = String(value);
  const firstVisible = text.replace(leadingIgnorable, "");
  const safe = /^[=+\-@]/u.test(firstVisible) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function transactionsToCsv(records: readonly Transaction[]): string {
  const rows = [
    ["Date", "Type", "Description", "Category", "Amount (minor units)", "Currency", "Notes"],
    ...records.map((record) => [
      record.date,
      record.type,
      record.title,
      record.categoryId,
      record.amountMinor,
      record.currency,
      record.notes,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
