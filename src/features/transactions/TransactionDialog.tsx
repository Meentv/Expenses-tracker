import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { useCreateTransaction, useUpdateTransaction } from "../../data/queries";
import { categoriesFor } from "../../domain/categories";
import { minorToAmountInput, parseAmountToMinor } from "../../domain/money";
import { todayIso } from "../../domain/periods";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "../../domain/schemas";
import type { Transaction, TransactionDraft } from "../../domain/types";
import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { SelectField, TextAreaField, TextField } from "../../ui/Field";

interface TransactionDialogProps {
  open: boolean;
  record: Transaction | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function defaultsFor(record: Transaction | null): TransactionFormValues {
  if (record) {
    return {
      type: record.type,
      title: record.title,
      amount: minorToAmountInput(record.amountMinor),
      categoryId: record.categoryId,
      date: record.date,
      notes: record.notes,
    };
  }

  return {
    type: "expense",
    title: "",
    amount: "",
    categoryId: "food",
    date: todayIso(),
    notes: "",
  };
}

export function TransactionDialog({ open, record, onClose, onSaved }: TransactionDialogProps) {
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: defaultsFor(record),
  });

  useEffect(() => {
    if (!open) return;
    reset(defaultsFor(record));
    setFormError("");
  }, [open, record, reset]);

  const type = watch("type");
  const categoryId = watch("categoryId");
  const categoryOptions = categoriesFor(type).map((category) => ({
    value: category.id,
    label: category.label,
  }));

  useEffect(() => {
    if (!open) return;
    if (!categoryOptions.some((option) => option.value === categoryId)) {
      setValue("categoryId", categoryOptions[0].value, { shouldValidate: true });
    }
  }, [open, categoryId, categoryOptions, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    const amountMinor = parseAmountToMinor(values.amount);
    if (amountMinor === null) return;

    const draft: TransactionDraft = {
      type: values.type,
      title: values.title,
      amountMinor,
      categoryId: values.categoryId,
      date: values.date,
      notes: values.notes,
    };

    try {
      if (record) {
        await updateTransaction.mutateAsync({ id: record.id, draft });
        onSaved("Transaction updated.");
      } else {
        await createTransaction.mutateAsync(draft);
        onSaved("Transaction recorded.");
      }
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The transaction could not be saved.");
    }
  });

  return (
    <Dialog
      open={open}
      title={record ? "Edit transaction" : "Record a transaction"}
      description="Amounts are stored exactly, to the kobo."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="transaction-form" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : record ? "Save changes" : "Save transaction"}
          </Button>
        </>
      }
    >
      <form id="transaction-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        <fieldset>
          <legend className="mb-1 block text-[13px] font-medium text-ink">Type</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["expense", "income"] as const).map((option) => (
              <label
                key={option}
                className={`flex h-9 cursor-pointer items-center justify-center rounded-md border text-sm capitalize focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-1 ${
                  type === option
                    ? "border-primary bg-primary text-primary-ink"
                    : "border-line bg-surface text-muted"
                }`}
              >
                <input type="radio" value={option} {...register("type")} className="sr-only" />
                {option}
              </label>
            ))}
          </div>
        </fieldset>

        <TextField
          id="transaction-title"
          label="Description"
          placeholder="Market run, December salary…"
          error={errors.title?.message}
          {...register("title")}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="transaction-amount"
            label="Amount"
            inputMode="decimal"
            placeholder="12500.00"
            hint="Naira, up to two decimals."
            error={errors.amount?.message}
            {...register("amount")}
          />
          <TextField
            id="transaction-date"
            label="Date"
            type="date"
            error={errors.date?.message}
            {...register("date")}
          />
        </div>

        <SelectField
          id="transaction-category"
          label="Category"
          options={categoryOptions}
          error={errors.categoryId?.message}
          {...register("categoryId")}
        />

        <TextAreaField
          id="transaction-notes"
          label="Notes (optional)"
          placeholder="Anything worth remembering about this record."
          error={errors.notes?.message}
          {...register("notes")}
        />

        {formError && (
          <p role="alert" className="rounded-md border border-negative/40 px-3 py-2 text-sm text-negative">
            {formError}
          </p>
        )}
      </form>
    </Dialog>
  );
}
