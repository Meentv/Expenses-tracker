import { describe, expect, it } from "vitest";

import { formatMoney, minorToAmountInput, parseAmountToMinor } from "./money";

describe("parseAmountToMinor", () => {
  it("converts naira to integer kobo", () => {
    expect(parseAmountToMinor("12500.40")).toBe(1_250_040);
  });

  it("accepts thousands separators and whole amounts", () => {
    expect(parseAmountToMinor("1,250")).toBe(125_000);
    expect(parseAmountToMinor("2500.")).toBe(250_000);
  });

  it("rejects zero, negatives, text and more than two decimals", () => {
    for (const value of ["0", "0.00", "-5", "abc", "1.234", "", "  "]) {
      expect(parseAmountToMinor(value)).toBeNull();
    }
  });

  it("rejects amounts beyond the safe storage limit", () => {
    expect(parseAmountToMinor("999999999999")).toBeNull();
  });
});

describe("minorToAmountInput", () => {
  it("round-trips through the form field format", () => {
    expect(minorToAmountInput(1_250_040)).toBe("12500.40");
  });
});

describe("formatMoney", () => {
  it("formats naira with the currency symbol and two decimals", () => {
    const formatted = formatMoney(1_250_040, "NGN");
    expect(formatted).toContain("₦");
    expect(formatted).toContain("12,500.40");
  });

  it("formats other supported currencies", () => {
    expect(formatMoney(100_000, "USD")).toContain("$");
  });
});
