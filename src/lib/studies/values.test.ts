import { describe, expect, it } from "vitest";
import { parseDecimal, parseResultValue } from "./values";

describe("parseDecimal", () => {
  it("accepts a decimal point or a decimal comma", () => {
    expect(parseDecimal("1.5")).toBe(1.5);
    expect(parseDecimal("1,5")).toBe(1.5);
    expect(parseDecimal(" 0,50 ")).toBe(0.5);
    expect(parseDecimal("357")).toBe(357);
  });
  it("accepts negative values and a leading separator", () => {
    expect(parseDecimal("-2,3")).toBe(-2.3);
    expect(parseDecimal(",5")).toBe(0.5);
  });
  it("rejects blanks and non-numeric text", () => {
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("   ")).toBeNull();
    expect(parseDecimal("Negativo")).toBeNull();
    expect(parseDecimal("1,2,3")).toBeNull();
    expect(parseDecimal("<65")).toBeNull();
    expect(parseDecimal("12 U/l")).toBeNull();
  });
});

describe("parseResultValue", () => {
  it("stores numbers as numeric values", () => {
    expect(parseResultValue("357")).toEqual({ value_numeric: 357, value_text: null });
    expect(parseResultValue("1,032")).toEqual({ value_numeric: 1.032, value_text: null });
    expect(parseResultValue("-0.4")).toEqual({ value_numeric: -0.4, value_text: null });
  });
  it("stores anything else as qualitative text", () => {
    expect(parseResultValue(" Negativo ")).toEqual({ value_numeric: null, value_text: "Negativo" });
    expect(parseResultValue("++")).toEqual({ value_numeric: null, value_text: "++" });
    expect(parseResultValue("<0,5")).toEqual({ value_numeric: null, value_text: "<0,5" });
  });
  it("returns null for a blank value", () => {
    expect(parseResultValue("")).toBeNull();
    expect(parseResultValue("  ")).toBeNull();
  });
});
