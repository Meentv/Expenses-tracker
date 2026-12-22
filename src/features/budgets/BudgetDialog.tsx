import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { useSaveBudget } from "../../data/queries";
import { minorToAmountInput, parseAmountToMinor } from "../../domain/money";
import { monthLabel } from "../../domain/periods";
import { budgetFormSchema, type BudgetFormValues } from "../../domain/schemas";
import type { Budget } from "../../domain/types";
import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { TextField } from "../../ui/Field";

interface BudgetDialogProps {
  open: boolean;
  month: string;
  existing: Budget | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function BudgetDialog({ open, month, existing, onClose, onSaved }: BudgetDialogProps) {
  const saveBudget = useSaveBudget();
  const [formError, setFormError] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: { amount: existing ? minorToAmountInput(existing.limitMinor) : "" },
  });

  useEffect(() => {
    if (!open) return;
    reset({ amount: existing ? minorToAmountInput(existing.limitMinor) : "" });
    setFormError("");
  }, [open, existing, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const limitMinor = parseAmountToMinor(values.amount);
    if (limitMinor === null) return;
    try {
      await saveBudget.mutateAsync({ month, limitMinor });
      onSaved(existing ? "Monthly budget updated." : "Monthly budget set.");
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The budget could not be saved.");
    }
  });

  return (
    <Dialog
      open={open}
      title={existing ? "Edit monthly budget" : "Set a monthly budget"}
      description={`One overall spending limit for ${monthLabel(month)}.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" form="budget-form" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save budget"}
          </Button>
        </>
      }
    >
      <form id="budget-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        <TextField
          id="budget-amount"
          label="Monthly spending limit"
          inputMode="decimal"
          placeholder="50000.00"
          hint="Naira, up to two decimals. All recorded expenses count toward this limit."
          error={errors.amount?.message}
          {...register("amount")}
        />
        {formError && <p role="alert" className="rounded-md border border-negative/40 px-3 py-2 text-sm text-negative">{formError}</p>}
      </form>
    </Dialog>
  );
}
