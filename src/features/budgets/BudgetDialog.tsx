import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { useSaveBudget } from "../../data/queries";
import { CATEGORIES } from "../../domain/categories";
import { minorToAmountInput, parseAmountToMinor } from "../../domain/money";
import { monthLabel } from "../../domain/periods";
import { budgetFormSchema, type BudgetFormValues } from "../../domain/schemas";
import type { Budget } from "../../domain/types";
import { Button } from "../../ui/Button";
import { Dialog } from "../../ui/Dialog";
import { SelectField, TextField } from "../../ui/Field";

interface BudgetDialogProps {
  open: boolean;
  month: string;
  existing: Budget | null;
  takenCategoryIds: string[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

const budgetableCategories = CATEGORIES.filter((category) => category.kind !== "income");

export function BudgetDialog({
  open,
  month,
  existing,
  takenCategoryIds,
  onClose,
  onSaved,
}: BudgetDialogProps) {
  const saveBudget = useSaveBudget();
  const [formError, setFormError] = useState("");

  const availableCategories = budgetableCategories.filter(
    (category) => !takenCategoryIds.includes(category.id) || category.id === existing?.categoryId,
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      categoryId: existing?.categoryId ?? availableCategories[0]?.id ?? "food",
      amount: existing ? minorToAmountInput(existing.limitMinor) : "",
    },
  });

  // Runs only when the dialog opens: re-running on every render would wipe what
  // the person is typing, because `availableCategories` is rebuilt each render.
  useEffect(() => {
    if (!open) return;
    const firstAvailable = budgetableCategories.find(
      (category) =>
        !takenCategoryIds.includes(category.id) || category.id === existing?.categoryId,
    );
    reset({
      categoryId: existing?.categoryId ?? firstAvailable?.id ?? "food",
      amount: existing ? minorToAmountInput(existing.limitMinor) : "",
    });
    setFormError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existing, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const limitMinor = parseAmountToMinor(values.amount);
    if (limitMinor === null) return;

    try {
      await saveBudget.mutateAsync({
        month,
        categoryId: values.categoryId,
        limitMinor,
      });
      onSaved(existing ? "Budget updated." : "Budget set.");
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The budget could not be saved.");
    }
  });

  return (
    <Dialog
      open={open}
      title={existing ? "Edit budget" : "Set a budget"}
      description={`A monthly limit for one spending category in ${monthLabel(month)}.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="budget-form"
            variant="primary"
            disabled={isSubmitting || availableCategories.length === 0}
          >
            {isSubmitting ? "Saving…" : "Save budget"}
          </Button>
        </>
      }
    >
      {availableCategories.length === 0 ? (
        <p className="text-sm text-muted">
          Every spending category already has a limit this month. Edit one of them instead.
        </p>
      ) : (
        <form id="budget-form" onSubmit={onSubmit} className="space-y-4" noValidate>
          <SelectField
            id="budget-category"
            label="Category"
            options={availableCategories.map((category) => ({
              value: category.id,
              label: category.label,
            }))}
            disabled={existing !== null}
            hint={existing ? "A budget stays on the category it was created for." : undefined}
            error={errors.categoryId?.message}
            {...register("categoryId")}
          />

          <TextField
            id="budget-amount"
            label="Monthly limit"
            inputMode="decimal"
            placeholder="50000.00"
            hint="Naira, up to two decimals."
            error={errors.amount?.message}
            {...register("amount")}
          />

          {formError && (
            <p role="alert" className="rounded-md border border-negative/40 px-3 py-2 text-sm text-negative">
              {formError}
            </p>
          )}
        </form>
      )}
    </Dialog>
  );
}
