import { describe, expect, it } from "vitest";
import { MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { buildLabRow, type DraftRow } from "./rows";

const draft = (patch: Partial<DraftRow>): DraftRow => ({
  panel: "biochemistry",
  analyte: "FAS",
  value: "357",
  unit: "U/l",
  reference: "20 - 155",
  method: "",
  ...patch,
});

describe("buildLabRow", () => {
  it("computes value, bounds, flag and code from a printed range", () => {
    expect(buildLabRow(draft({}))).toEqual({
      ok: true,
      value: {
        panel: "biochemistry",
        analyte: "FAS",
        analyte_code: "alp",
        value_numeric: 357,
        value_text: null,
        unit: "U/l",
        ref_low: 20,
        ref_high: 155,
        ref_text: "20 - 155",
        method: null,
        flag: "high",
      },
    });
  });

  it("keeps strict comparators in the reference text so the limit stays excluded", () => {
    const result = buildLabRow(draft({ analyte: "Cortisol", value: "65", reference: "<65" }));
    expect(result.ok && result.value).toMatchObject({ ref_low: null, ref_high: null, ref_text: "<65", flag: "high" });
  });

  it("reads decimal commas in values and references", () => {
    const result = buildLabRow(draft({ analyte: "Hto", panel: "hemogram", value: "5,4", reference: "5,5 - 8,5", unit: "" }));
    expect(result.ok && result.value).toMatchObject({ value_numeric: 5.4, ref_low: 5.5, ref_high: 8.5, unit: null, flag: "low" });
  });

  it("keeps qualitative values as text without a flag", () => {
    const result = buildLabRow(draft({ panel: "urinalysis", analyte: "Glucosa", value: "Negativo", reference: "Negativo", unit: "" }));
    expect(result.ok && result.value).toMatchObject({
      analyte_code: "urine_glucose",
      value_numeric: null,
      value_text: "Negativo",
      ref_low: null,
      ref_high: null,
      ref_text: "Negativo",
      flag: null,
    });
  });

  it("clips long text", () => {
    const result = buildLabRow(draft({ analyte: "a".repeat(300), method: "m".repeat(300) }));
    expect(result.ok && result.value.analyte.length).toBe(MAX_RESULT_TEXT);
    expect(result.ok && result.value.method?.length).toBe(MAX_RESULT_TEXT);
  });

  it("rejects rows without analyte, value or a known panel", () => {
    expect(buildLabRow(draft({ analyte: "  " }))).toEqual({ ok: false, error: "analyteRequired" });
    expect(buildLabRow(draft({ value: " " }))).toEqual({ ok: false, error: "valueRequired" });
    expect(buildLabRow(draft({ panel: "blood" as DraftRow["panel"] }))).toEqual({ ok: false, error: "invalidPanel" });
  });
});
