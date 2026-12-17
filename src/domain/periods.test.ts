import { describe, expect, it } from "vitest";

import { formatDate, isIsoDate, monthLabel, shiftMonth, todayIso } from "./periods";

describe("isIsoDate", () => {
  it("accepts real calendar dates", () => {
    expect(isIsoDate("2026-12-17")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
  });

  it("rejects impossible or malformed dates", () => {
    expect(isIsoDate("2026-02-31")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("17/12/2026")).toBe(false);
  });
});

describe("monthLabel", () => {
  it("formats a month key for people", () => {
    expect(monthLabel("2026-12")).toBe("December 2026");
  });

  it("returns the key unchanged when it is not a month", () => {
    expect(monthLabel("not-a-month")).toBe("not-a-month");
  });
});

describe("shiftMonth", () => {
  it("crosses year boundaries in both directions", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("formatDate", () => {
  it("formats a stored date without timezone drift", () => {
    expect(formatDate("2026-12-17")).toBe("17 Dec 2026");
  });
});

describe("todayIso", () => {
  it("uses the local calendar day rather than UTC", () => {
    const localMidnight = new Date(2026, 11, 17, 0, 30);
    expect(todayIso(localMidnight)).toBe("2026-12-17");
  });
});
