import { useState } from "react";

import {
  useClearData,
  useExportData,
  useImportData,
  useSaveSettings,
  useSettings,
} from "../../data/queries";
import { useAuth } from "../../app/AuthContext";
import { httpsCallable } from "firebase/functions";
import { exportBundleSchema } from "../../domain/schemas";
import { todayIso } from "../../domain/periods";
import type { CurrencyCode, ExportBundle, ThemePreference, UserSettings } from "../../domain/types";
import { downloadJson, downloadText } from "../../lib/download";
import { firebaseFunctions, senderKitRemindersEnabled } from "../../lib/firebase";
import { transactionsToCsv } from "../../lib/csv";
import { Button } from "../../ui/Button";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { controlClass } from "../../ui/Field";
import { PageHeader } from "../../ui/PageHeader";
import { Panel } from "../../ui/Panel";
import { useToast } from "../../ui/Toast";

const CURRENCIES: ReadonlyArray<{ value: CurrencyCode; label: string }> = [
  { value: "NGN", label: "Nigerian naira (₦)" },
  { value: "USD", label: "US dollar ($)" },
  { value: "GBP", label: "Pound sterling (£)" },
  { value: "EUR", label: "Euro (€)" },
];

const THEMES: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export function SettingsPage() {
  const auth = useAuth();
  const settings = useSettings();
  const saveSettings = useSaveSettings();
  const exportData = useExportData();
  const importData = useImportData();
  const clearData = useClearData();
  const { notify } = useToast();

  const [confirmClear, setConfirmClear] = useState(false);
  const [importError, setImportError] = useState("");
  const [pendingImport, setPendingImport] = useState<ExportBundle | null>(null);
  const [reminderBusy, setReminderBusy] = useState(false);

  const current: UserSettings = settings.data ?? { currency: "NGN", theme: "system", emailReminders: false };

  const updateSetting = async (patch: Partial<UserSettings>) => {
    try {
      await saveSettings.mutateAsync({ ...current, ...patch });
      notify("Preferences saved.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save the preference.", "error");
    }
  };

  const handleExport = async () => {
    try {
      const bundle = await exportData.mutateAsync();
      downloadJson(`meenpocket-backup-${todayIso()}.json`, bundle);
      notify("Backup downloaded.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The backup could not be created.", "error");
    }
  };

  const handleCsvExport = async () => {
    try {
      const bundle = await exportData.mutateAsync();
      downloadText(`meenpocket-transactions-${todayIso()}.csv`, transactionsToCsv(bundle.transactions), "text/csv;charset=utf-8");
      notify("Transactions downloaded as CSV.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Transactions could not be exported.", "error");
    }
  };

  const handleReminder = async () => {
    if (!firebaseFunctions) return;
    setReminderBusy(true);
    try {
      const send = httpsCallable(firebaseFunctions, "sendMonthlyReminder");
      const result = await send({});
      const status = (result.data as { status?: string }).status;
      notify(status === "already-requested" ? "This month’s reminder was already requested." : "Reminder request accepted.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The reminder could not be requested.", "error");
    } finally {
      setReminderBusy(false);
    }
  };

  const handleImport = async (file: File) => {
    setImportError("");

    if (file.size > MAX_BACKUP_BYTES) {
      setImportError("That file is larger than 5 MB. Choose a MEENPOCKET backup.");
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setImportError("That file is not valid JSON.");
      return;
    }

    const result = exportBundleSchema.safeParse(parsed);
    if (!result.success) {
      setImportError("That file is not a MEENPOCKET backup. Nothing was changed.");
      return;
    }

    setPendingImport(result.data);
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    try {
      await importData.mutateAsync(pendingImport);
      setPendingImport(null);
      notify("Backup restored. Your ledger has been replaced.");
    } catch (error) {
      setPendingImport(null);
      setImportError(error instanceof Error ? error.message : "The backup could not be restored.");
    }
  };

  const handleClear = async () => {
    try {
      await clearData.mutateAsync();
      setConfirmClear(false);
      notify("Local records cleared.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The records could not be cleared.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description={auth.configured ? "Appearance, currency and a portable copy of your account data." : "Appearance, currency and copies of the data held in this browser."}
      />

      <Panel title="Appearance" description="The interface follows your system unless you choose otherwise.">
        <fieldset>
          <legend className="text-[13px] font-medium text-ink">Theme</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {THEMES.map((option) => (
              <label
                key={option.value}
                className={`flex h-9 cursor-pointer items-center justify-center rounded-md border text-sm focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-1 ${
                  current.theme === option.value
                    ? "border-primary bg-primary text-primary-ink"
                    : "border-line bg-surface text-muted"
                }`}
              >
                <input
                  type="radio"
                  name="theme"
                  value={option.value}
                  checked={current.theme === option.value}
                  onChange={() => void updateSetting({ theme: option.value })}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Panel>

      <Panel
        title="Currency"
        description="Used for every amount in the app. Changing it changes formatting only — recorded amounts are never converted."
      >
        <label htmlFor="settings-currency" className="block max-w-sm">
          <span className="mb-1 block text-[13px] font-medium text-ink">Display currency</span>
          <select
            id="settings-currency"
            value={current.currency}
           