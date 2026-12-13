import { describe, expect, it } from "vitest";
import { formatNumber, formatReference, formatSigned, formatValue, withPercent } from "./format";

const base = { value_numeric: null, value_text: null, unit: null, ref_low: null, ref_high: null, ref_text: null };

describe("formatNumber", () => {
  it("uses a decimal comma without grouping", () => {
    expect(formatNumber(0.5)).toBe("0,5");
    expect(formatNumber(1032)).toBe("1032");
    expect(formatNumber(1.032)).toBe("1,032");
  });
});

describe("formatValue", () => {
  it("joins the value and the unit", () => {
    expect(formatValue({ ...base, value_numeric: 357, unit: "U/l" })).toBe("357 U/l");
    expect(formatValue({ ...base, value_text: "Negativo" })).toBe("Negativo");
    expect(formatValue(base)).toBe("—");
  });
});

describe("formatReference", () => {
  it("prefers the printed reference text", () => {
    expect(formatReference({ ...base, ref_low: 0, ref_high: 65, ref_text: "<65" })).toBe("<65");
  });
  it("formats numeric limits", () => {
    expect(formatReference({ ...base, ref_low: 0.6, ref_high: 6 })).toBe("0,6–6");
    expect(formatReference({ ...base, ref_low: 2 })).toBe("≥ 2");
    expect(formatReference({ ...base, ref_high: 0.5 })).toBe("≤ 0,5");
    expect(formatReference(base)).toBe("—");
  });
});

describe("formatSigned and withPercent", () => {
  it("prints the sign of a change and its percentage", () => {
    expect(formatSigned(329)).toBe("+329");
    expect(formatSigned(-0.3)).toBe("−0,3");
    expect(formatSigned(0)).toBe("0");
    expect(withPercent("+329", 18)).toBe("+329 (+18 %)");
    expect(withPercent("1", null)).toBe("1");
  });
});
