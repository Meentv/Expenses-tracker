import { useState } from "react";

import {
  useClearData,
  useExportData,
  useImportData,
  useSaveSettings,
  useSettings,
} from "../../data/queries";
import { exportBundleSchema } from "../../domain/schemas";
import { todayIso } from "../../domain/periods";
import type { CurrencyCode, ThemePreference, UserSettings } from "../../domain/types";
import { downloadJson } from "../../lib/download";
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
  const settings = useSettings();
  const saveSettings = useSaveSettings();
  const exportData = useExportData();
  const importData = useImportData();
  const clearData = useClearData();
  const { notify } = useToast();

  const [confirmClear, setConfirmClear] = useState(false);
  const [importError, setImportError] = useState("");

  const current: UserSettings = settings.data ?? { currency: "NGN", theme: "system" };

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

    try {
      await importData.mutateAsync(result.data);
      notify("Backup restored. Your ledger has been replaced.");
    } catch (error) {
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
        description="Appearance, currency and a copy of the data held in this browser."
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
            onChange={(event) =>
              void updateSetting({ currency: event.target.value as CurrencyCode })
            }
            className={controlClass}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency.value} value={currency.value}>
                {currency.label}
              </option>
            ))}
          </select>
        </label>
      </Panel>

      <Panel
        title="Your data"
        description="A backup is the only copy that leaves this browser, and only when you download it."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={handleExport} disabled={exportData.isPending}>
              {exportData.isPending ? "Preparing…" : "Export JSON backup"}
            </Button>
            <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3.5 text-sm font-medium text-ink hover:bg-raised">
              Import a backup
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void handleImport(file);
                }}
              />
            </label>
            <Button variant="danger" onClick={() => setConfirmClear(true)}>
              Clear local records
            </Button>
          </div>

          <p className="text-sm text-muted">
            Importing replaces every transaction and budget on this device with the contents of the
            file. Clearing removes them permanently.
          </p>

          {importError && (
            <p role="alert" className="rounded-md border border-negative/40 px-3 py-2 text-sm text-negative">
              {importError}
            </p>
          )}
        </div>
      </Panel>

      <Panel title="Cloud account" description="Not connected in this build.">
        <div className="space-y-2 text-sm text-muted">
          <p>
            Records currently live in this browser only. They are not synced, not shared between
            devices, and not recoverable if this browser&apos;s storage is cleared without a backup.
          </p>
          <p>
            Firebase sign-in and Firestore sync are the next build stage. Until they are configured
            and tested, nothing here claims to be an online account.
          </p>
        </div>
      </Panel>

      <ConfirmDialog
        open={confirmClear}
        title="Clear every record on this device?"
        description="All transactions and budgets will be deleted. Export a backup first if you might need them."
        confirmLabel="Clear records"
        busy={clearData.isPending}
        onConfirm={handleClear}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  );
}
