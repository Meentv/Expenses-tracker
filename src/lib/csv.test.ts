import { describe, expect, it } from "vitest";

import { csvCell } from "./csv";

describe("csvCell", () => {
  it("neutralizes spreadsheet formulas after spaces and control characters", () => {
    expect(csvCell("  =1+1")).toBe('"\'  =1+1"');
    expect(csvCell("\t@SUM(A1:A2)")).toBe('"\'\t@SUM(A1:A2)"');
  });

  it("quotes commas and doubles embedded quote characters", () => {
    expect(csvCell('Lunch, "market"')).toBe('"Lunch, ""market"""');
  });
});
