import { describe, expect, it } from "vitest";
import { parseReferenceText } from "./reference";

describe("parseReferenceText", () => {
  it("parses upper limits", () => {
    expect(parseReferenceText("<65")).toEqual({ low: null, high: 65, lowInclusive: true, highInclusive: false });
    expect(parseReferenceText("≤ 0,50")).toEqual({ low: null, high: 0.5, lowInclusive: true, highInclusive: true });
    expect(parseReferenceText("<= 1.2")).toEqual({ low: null, high: 1.2, lowInclusive: true, highInclusive: true });
    expect(parseReferenceText("hasta 30")).toEqual({ low: null, high: 30, lowInclusive: true, highInclusive: true });
  });
  it("parses lower limits", () => {
    expect(parseReferenceText(">1.5")).toEqual({ low: 1.5, high: null, lowInclusive: false, highInclusive: true });
    expect(parseReferenceText("≥ 2")).toEqual({ low: 2, high: null, lowInclusive: true, highInclusive: true });
  });
  it("parses ranges with en dash, hyphen and prefixes", () => {
    const range = { low: 0.6, high: 6, lowInclusive: true, highInclusive: true };
    expect(parseReferenceText("0.6–6")).toEqual(range);
    expect(parseReferenceText("0,6 - 6")).toEqual(range);
    expect(parseReferenceText("canine 0.6–6")).toEqual(range);
    expect(parseReferenceText("0,6 a 6")).toEqual(range);
    expect(parseReferenceText("0 — 300 U/l")).toEqual({ low: 0, high: 300, lowInclusive: true, highInclusive: true });
  });
  it("supports negative range bounds", () => {
    expect(parseReferenceText("-4 - 2")).toEqual({ low: -4, high: 2, lowInclusive: true, highInclusive: true });
  });
  it("returns null for text without a usable bound", () => {
    expect(parseReferenceText("")).toBeNull();
    expect(parseReferenceText("Negativo")).toBeNull();
    expect(parseReferenceText("6 - 0.6")).toBeNull();
  });
});
