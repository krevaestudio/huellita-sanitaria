import { describe, expect, it } from "vitest";
import { changeFrom, previousResults, referenceGap } from "./compare";

type Row = Parameters<typeof referenceGap>[0] & { id: string; sampled_on: string; analyte_code: string | null; unit: string | null };

const result = (patch: Partial<Row>): Row => ({
  id: "r1",
  sampled_on: "2026-10-14",
  analyte_code: "amylase",
  value_numeric: 2129 as number | null,
  unit: "/ul" as string | null,
  ref_low: 0 as number | null,
  ref_high: 1500 as number | null,
  ref_text: "0 - 1500" as string | null,
  flag: "high" as "low" | "normal" | "high" | "abnormal" | null,
  ...patch,
});

describe("referenceGap", () => {
  it("measures how far a high value is above the upper limit", () => {
    expect(referenceGap(result({}))).toEqual({ side: "above", amount: 629, percent: 42 });
  });

  it("measures how far a low value is below the lower limit, without float noise", () => {
    expect(referenceGap(result({ value_numeric: 0.5, ref_low: 0.6, ref_high: 1.4, flag: "low" }))).toEqual({ side: "below", amount: 0.1, percent: -17 });
  });

  it("reads limits from the printed reference when the columns are empty", () => {
    expect(referenceGap(result({ value_numeric: 14.49, ref_low: null, ref_high: null, ref_text: "Hasta 0.50", flag: "high" }))).toEqual({
      side: "above",
      amount: 13.99,
      percent: 2798,
    });
  });

  it("has no percentage against a zero limit and nothing for values in range or without numbers", () => {
    expect(referenceGap(result({ value_numeric: -1, ref_low: 0, flag: "low" }))).toEqual({ side: "below", amount: 1, percent: null });
    expect(referenceGap(result({ value_numeric: 900, flag: "normal" }))).toBeNull();
    expect(referenceGap(result({ value_numeric: null, flag: "abnormal" }))).toBeNull();
  });
});

describe("previousResults", () => {
  const history = [
    result({ id: "new", sampled_on: "2026-10-14", value_numeric: 2129 }),
    result({ id: "same-day", sampled_on: "2026-10-14", value_numeric: 2000 }),
    result({ id: "mid", sampled_on: "2026-06-02", value_numeric: 1800 }),
    result({ id: "other-unit", sampled_on: "2026-08-01", value_numeric: 35, unit: "U/L" }),
    result({ id: "text", sampled_on: "2026-09-01", value_numeric: null }),
    result({ id: "old", sampled_on: "2026-01-10", value_numeric: 1200 }),
    result({ id: "other-analyte", sampled_on: "2026-09-01", analyte_code: "urea", value_numeric: 31 }),
  ];

  it("pairs each numeric result with the latest earlier result of the same analyte and unit", () => {
    const previous = previousResults(history, history);
    expect(previous.get("new")?.id).toBe("mid");
    expect(previous.get("mid")?.id).toBe("old");
    expect(previous.has("old")).toBe(false);
    expect(previous.has("other-analyte")).toBe(false);
    expect(previous.has("text")).toBe(false);
  });

  it("treats units case-insensitively and needs an analyte code", () => {
    const rows = [result({ id: "a", unit: "/UL" }), result({ id: "b", sampled_on: "2026-01-01", unit: "/ul" })];
    expect(previousResults(rows, rows).get("a")?.id).toBe("b");
    const uncoded = rows.map((row) => ({ ...row, analyte_code: null }));
    expect(previousResults(uncoded, uncoded).size).toBe(0);
  });
});

describe("changeFrom", () => {
  it("gives the difference and the relative change", () => {
    expect(changeFrom(result({ value_numeric: 2129 }), result({ value_numeric: 1800 }))).toEqual({ delta: 329, percent: 18 });
    expect(changeFrom(result({ value_numeric: 0.9 }), result({ value_numeric: 1.2 }))).toEqual({ delta: -0.3, percent: -25 });
    expect(changeFrom(result({ value_numeric: 3 }), result({ value_numeric: 0 }))).toEqual({ delta: 3, percent: null });
  });
});
