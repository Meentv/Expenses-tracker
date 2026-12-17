import type { CurrencyCode } from "./types";

/** ₦999,999,999.99 — large enough for household finances, small enough to stay exact. */
const MAX_MINOR_UNITS = 99_999_999_999;

/**
 * Converts what a person typed ("12,500.40") into integer minor units (1250040).
 * Returns null for anything that is not a positive amount with at most two decimals.
 */
export function parseAmountToMinor(input: string): number | null {
  const cleaned = input.replace(/,/g, "").replace(/^₦/, "").trim();
  if (!/^\d{1,12}(\.\d{0,2})?$/.test(cleaned)) return null;

  const [wholePart, fractionPart = ""] = cleaned.split(".");
  const minor = Number(wholePart) * 100 + Number(fractionPart.padEnd(2, "0"));

  if (!Number.isSafeInteger(minor) || minor <= 0 || minor > MAX_MINOR_UNITS) return null;
  return minor;
}

/** Turns 1250040 back into "12500.40" for editing an existing record. */
export function minorToAmountInput(minor: number): string {
  return (minor / 100).toFixed(2);
}

const formatters = new Map<CurrencyCode, Intl.NumberFormat>();

export function formatMoney(minor: number, currency: CurrencyCode = "NGN"): string {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    formatters.set(currency, formatter);
  }
  return formatter.format(minor / 100);
}
