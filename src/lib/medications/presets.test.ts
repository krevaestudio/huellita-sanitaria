import { describe, expect, it } from "vitest";
import {
  AS_NEEDED,
  frequencyChoice,
  frequencyLabel,
  OTHER,
  parseFrequencyChoice,
  parseQuantityChoice,
  quantityChoice,
  regimenSummary,
} from "./presets";

const labels = { every: "cada {hours} h", asNeeded: "a demanda", weekly: "una vez por semana" };

describe("parseQuantityChoice", () => {
  it("accepts a preset", () => {
    expect(parseQuantityChoice("3/4", "")).toEqual({ ok: true, value: "3/4" });
  });
  it("uses the trimmed free text for Other", () => {
    expect(parseQuantityChoice(OTHER, " 1 1/2 ")).toEqual({ ok: true, value: "1 1/2" });
  });
  it("ignores the free text when a preset is chosen", () => {
    expect(parseQuantityChoice("1/2", "2")).toEqual({ ok: true, value: "1/2" });
  });
  it.each([
    ["", ""],
    [OTHER, "  "],
  ])("requires a quantity (%j, %j)", (choice, other) => {
    expect(parseQuantityChoice(choice, other)).toEqual({ ok: false, error: "doseRequired" });
  });
  it("rejects an unknown choice", () => {
    expect(parseQuantityChoice("5/8", "")).toEqual({ ok: false, error: "invalidDose" });
  });
  it("rejects overly long free text", () => {
    expect(parseQuantityChoice(OTHER, "x".repeat(51))).toEqual({ ok: false, error: "invalidDose" });
  });
});

describe("parseFrequencyChoice", () => {
  it("accepts preset hours", () => {
    expect(parseFrequencyChoice("12", "")).toEqual({ ok: true, value: 12 });
    expect(parseFrequencyChoice("168", "")).toEqual({ ok: true, value: 168 });
  });
  it("maps as-needed to null", () => {
    expect(parseFrequencyChoice(AS_NEEDED, "")).toEqual({ ok: true, value: null });
  });
  it("parses Other hours, accepting a decimal comma", () => {
    expect(parseFrequencyChoice(OTHER, "36")).toEqual({ ok: true, value: 36 });
    expect(parseFrequencyChoice(OTHER, "1,5")).toEqual({ ok: true, value: 1.5 });
  });
  it("requires a choice", () => {
    expect(parseFrequencyChoice("", "")).toEqual({ ok: false, error: "frequencyRequired" });
  });
  it.each(["", "0", "abc", "1000", "-4"])("rejects Other hours %j", (hours) => {
    expect(parseFrequencyChoice(OTHER, hours)).toEqual({ ok: false, error: "invalidFrequency" });
  });
  it("rejects an unknown preset", () => {
    expect(parseFrequencyChoice("36", "")).toEqual({ ok: false, error: "invalidFrequency" });
  });
});

describe("form defaults from stored values", () => {
  it("selects a matching quantity preset, otherwise Other with the stored text", () => {
    expect(quantityChoice("1/4")).toEqual({ choice: "1/4", other: "" });
    expect(quantityChoice("1/4 comprimido")).toEqual({ choice: OTHER, other: "1/4 comprimido" });
    expect(quantityChoice(undefined)).toEqual({ choice: "", other: "" });
  });
  it("selects a matching frequency preset, as-needed for null, otherwise Other", () => {
    expect(frequencyChoice(12)).toEqual({ choice: "12", other: "" });
    expect(frequencyChoice(null)).toEqual({ choice: AS_NEEDED, other: "" });
    expect(frequencyChoice(36)).toEqual({ choice: OTHER, other: "36" });
    expect(frequencyChoice(undefined)).toEqual({ choice: "", other: "" });
  });
});

describe("frequencyLabel", () => {
  it("formats hours with a decimal comma", () => {
    expect(frequencyLabel(12, labels)).toBe("cada 12 h");
    expect(frequencyLabel(1.5, labels)).toBe("cada 1,5 h");
  });
  it("uses the weekly label for 168 h and the as-needed label for null", () => {
    expect(frequencyLabel(168, labels)).toBe("una vez por semana");
    expect(frequencyLabel(null, labels)).toBe("a demanda");
  });
});

describe("regimenSummary", () => {
  it("joins quantity and frequency", () => {
    expect(regimenSummary({ dose: "1/4", frequency_hours: 12 }, labels)).toBe("1/4 cada 12 h");
    expect(regimenSummary({ dose: "1", frequency_hours: 24 }, labels)).toBe("1 cada 24 h");
  });
  it("handles Other values and as-needed", () => {
    expect(regimenSummary({ dose: "1 1/2", frequency_hours: 36 }, labels)).toBe("1 1/2 cada 36 h");
    expect(regimenSummary({ dose: "1/2", frequency_hours: null }, labels)).toBe("1/2 a demanda");
    expect(regimenSummary({ dose: "1/2", frequency_hours: 168 }, labels)).toBe("1/2 una vez por semana");
  });
});
