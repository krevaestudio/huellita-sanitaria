import { describe, expect, it } from "vitest";
import { computeFlag, isOutOfRange } from "./flags";

const base = { value_numeric: null, value_text: null, ref_low: null, ref_high: null, ref_text: null };

describe("computeFlag", () => {
  it("compares numeric values with numeric limits", () => {
    expect(computeFlag({ ...base, value_numeric: 357, ref_low: 0, ref_high: 300 })).toBe("high");
    expect(computeFlag({ ...base, value_numeric: 2, ref_low: 5, ref_high: 10 })).toBe("low");
    expect(computeFlag({ ...base, value_numeric: 7, ref_low: 5, ref_high: 10 })).toBe("normal");
  });
  it("treats values equal to the limits as normal", () => {
    expect(computeFlag({ ...base, value_numeric: 5, ref_low: 5, ref_high: 10 })).toBe("normal");
    expect(computeFlag({ ...base, value_numeric: 10, ref_low: 5, ref_high: 10 })).toBe("normal");
    expect(computeFlag({ ...base, value_numeric: 0.5, ref_text: "≤ 0,50" })).toBe("normal");
    expect(computeFlag({ ...base, value_numeric: 6, ref_text: "0,6 - 6" })).toBe("normal");
  });
  it("supports one-sided numeric limits", () => {
    expect(computeFlag({ ...base, value_numeric: 12, ref_high: 10 })).toBe("high");
    expect(computeFlag({ ...base, value_numeric: 1, ref_low: 2 })).toBe("low");
  });
  it("falls back to the reference text", () => {
    expect(computeFlag({ ...base, value_numeric: 70, ref_text: "<65" })).toBe("high");
    expect(computeFlag({ ...base, value_numeric: 65, ref_text: "<65" })).toBe("high");
    expect(computeFlag({ ...base, value_numeric: 40, ref_text: "<65" })).toBe("normal");
    expect(computeFlag({ ...base, value_numeric: 1.5, ref_text: ">1.5" })).toBe("low");
    expect(computeFlag({ ...base, value_numeric: 0.4, ref_text: "canine 0.6–6" })).toBe("low");
  });
  it("prefers numeric limits over the text", () => {
    expect(computeFlag({ ...base, value_numeric: 50, ref_high: 40, ref_text: "<65" })).toBe("high");
  });
  it("returns null without a usable reference", () => {
    expect(computeFlag({ ...base, value_numeric: 50 })).toBeNull();
    expect(computeFlag({ ...base, value_numeric: 50, ref_text: "ver informe" })).toBeNull();
  });
  it("uses the manual choice for qualitative values", () => {
    expect(computeFlag({ ...base, value_text: "++" }, "abnormal")).toBe("abnormal");
    expect(computeFlag({ ...base, value_text: "Negativo" }, "normal")).toBe("normal");
    expect(computeFlag({ ...base, value_text: "Negativo" })).toBeNull();
    expect(computeFlag({ ...base, value_text: "Negativo" }, "high")).toBeNull();
  });
  it("ignores the manual choice for numeric values", () => {
    expect(computeFlag({ ...base, value_numeric: 7, ref_low: 5, ref_high: 10 }, "abnormal")).toBe("normal");
  });
});

describe("isOutOfRange", () => {
  it("flags low, high and abnormal", () => {
    expect(isOutOfRange("low")).toBe(true);
    expect(isOutOfRange("high")).toBe(true);
    expect(isOutOfRange("abnormal")).toBe(true);
    expect(isOutOfRange("normal")).toBe(false);
    expect(isOutOfRange(null)).toBe(false);
  });
});
