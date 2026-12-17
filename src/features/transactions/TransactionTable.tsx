import { categoryLabel } from "../../domain/categories";
import { formatMoney } from "../../domain/money";
import { formatDate } from "../../domain/periods";
import type { CurrencyCode, Transaction } from "../../domain/types";
import { Button } from "../../ui/Button";

interface TransactionTableProps {
  records: readonly Transaction[];
  currency: CurrencyCode;
  onEdit: (record: Transaction) => void;
  onDelete: (record: Transaction) => void;
}

export function TransactionTable({ records, currency, onEdit, onDelete }: TransactionTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[38rem] border-collapse text-sm">
        <caption className="sr-only">Recorded income and expenses, newest first</caption>
        <thead>
          <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.14em] text-faint">
            <th scope="col" className="py-2 pr-3 font-medium">
              Date
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Description
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Category
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">
              Amount
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id} className="border-b border-line/70 align-top last:border-0">
              <td className="whitespace-nowrap py-3 pr-3 text-muted tnum">
                {formatDate(record.date)}
              </td>
              <td className="py-3 pr-3">
                <p className="font-medium text-ink">{record.title}</p>
                {record.notes && <p className="mt-0.5 max-w-md text-xs text-muted">{record.notes}</p>}
              </td>
              <td className="py-3 pr-3 text-muted">{categoryLabel(record.categoryId)}</td>
              <td
                className={`whitespace-nowrap py-3 pr-3 text-right tnum ${
                  record.type === "income" ? "text-positive" : "text-negative"
                }`}
              >
                {record.type === "income" ? "+" : "−"}
                {formatMoney(record.amountMinor, record.currency || currency)}
              </td>
              <td className="whitespace-nowrap py-3 text-right">
                <Button size="sm" variant="ghost" onClick={() => onEdit(record)}>
                  Edit<span className="sr-only"> {record.title}</span>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onDelete(record)}>
                  Delete<span className="sr-only"> {record.title}</span>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
