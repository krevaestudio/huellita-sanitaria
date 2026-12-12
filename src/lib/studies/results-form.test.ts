import { describe, expect, it } from "vitest";
import { parseResultBatch, parseResultRow } from "./results-form";

const DOC = "0f8fad5b-d9cb-469f-a165-70867728950e";

function batch(header: Record<string, string>, rows: Record<string, string>[]) {
  const data = new FormData();
  for (const [key, value] of Object.entries(header)) data.set(key, value);
  const keys = ["analyte", "analyte_code", "value", "unit", "ref_low", "ref_high", "ref_text", "method", "manual_flag"];
  for (const row of rows) for (const key of keys) data.append(key, row[key] ?? "");
  return data;
}

const header = { document_id: DOC, sampled_on: "2026-03-02", lab: " Lab A ", panel: "biochemistry" };

describe("parseResultBatch", () => {
  it("builds insertable rows with derived code and flag", () => {
    const result = parseResultBatch(
      batch(header, [
        { analyte: "FAS", value: "357", unit: "U/l", ref_low: "0", ref_high: "300" },
        { analyte: "Proteína", analyte_code: "uprot", value: "++", manual_flag: "abnormal" },
        {},
        { analyte: "Cortisol", value: "2,5", ref_text: "≤ 0,50", method: "CLIA" },
      ]),
    );
    expect(result).toEqual({
      ok: true,
      value: [
        {
          document_id: DOC, sampled_on: "2026-03-02", lab: "Lab A", panel: "biochemistry",
          analyte: "FAS", analyte_code: "alp", value_numeric: 357, value_text: null, unit: "U/l",
          ref_low: 0, ref_high: 300, ref_text: null, method: null, flag: "high",
        },
        {
          document_id: DOC, sampled_on: "2026-03-02", lab: "Lab A", panel: "biochemistry",
          analyte: "Proteína", analyte_code: "uprot", value_numeric: null, value_text: "++", unit: null,
          ref_low: null, ref_high: null, ref_text: null, method: null, flag: "abnormal",
        },
        {
          document_id: DOC, sampled_on: "2026-03-02", lab: "Lab A", panel: "biochemistry",
          analyte: "Cortisol", analyte_code: "cortisol", value_numeric: 2.5, value_text: null, unit: null,
          ref_low: null, ref_high: null, ref_text: "≤ 0,50", method: "CLIA", flag: "high",
        },
      ],
    });
  });

  it("validates the header", () => {
    expect(parseResultBatch(batch({ ...header, document_id: "" }, [{ analyte: "A", value: "1" }]))).toEqual({ ok: false, error: "documentRequired" });
    expect(parseResultBatch(batch({ ...header, sampled_on: "" }, [{ analyte: "A", value: "1" }]))).toEqual({ ok: false, error: "sampledOnRequired" });
    expect(parseResultBatch(batch({ ...header, sampled_on: "2026-13-01" }, [{ analyte: "A", value: "1" }]))).toEqual({ ok: false, error: "invalidDate" });
  });

  it("requires at least one row", () => {
    expect(parseResultBatch(batch(header, [{}]))).toEqual({ ok: false, error: "rowsRequired" });
  });

  it("reports the first invalid row (1-based)", () => {
    expect(parseResultBatch(batch(header, [{ analyte: "A", value: "1" }, { value: "2" }]))).toEqual({ ok: false, error: "analyteRequired", row: 2 });
    expect(parseResultBatch(batch(header, [{ analyte: "A" }]))).toEqual({ ok: false, error: "valueRequired", row: 1 });
    expect(parseResultBatch(batch(header, [{ analyte: "A", value: "1", ref_low: "x" }]))).toEqual({ ok: false, error: "invalidReference", row: 1 });
    expect(parseResultBatch(batch(header, [{ analyte: "A", value: "1", ref_low: "9", ref_high: "3" }]))).toEqual({ ok: false, error: "invalidReference", row: 1 });
  });
});

describe("panel-aware analyte codes", () => {
  it("derives urine codes for a urinalysis batch unless a code is given", () => {
    const result = parseResultBatch(
      batch({ ...header, panel: "urinalysis" }, [
        { analyte: "Leucocitos", value: "2" },
        { analyte: "Glucosa", analyte_code: "glucose", value: "Negativo" },
      ]),
    );
    expect(result.ok && result.value.map((row) => row.analyte_code)).toEqual(["urine_wbc", "glucose"]);
  });

  it("derives the urine code when editing one row", () => {
    const data = new FormData();
    for (const [key, value] of Object.entries({ sampled_on: "2026-03-02", panel: "urinalysis", analyte: "Glucosa", analyte_code: "", value: "Negativo" })) data.set(key, value);
    const result = parseResultRow(data);
    expect(result.ok && result.value.analyte_code).toBe("urine_glucose");
  });
});

describe("parseResultRow", () => {
  it("parses one row with its own header fields", () => {
    const data = new FormData();
    for (const [key, value] of Object.entries({ sampled_on: "2026-03-02", panel: "", lab: "", analyte: "Hto", analyte_code: "", value: "45,5", ref_low: "37", ref_high: "55" })) data.set(key, value);
    expect(parseResultRow(data)).toEqual({
      ok: true,
      value: {
        sampled_on: "2026-03-02", lab: null, panel: null,
        analyte: "Hto", analyte_code: "hct", value_numeric: 45.5, value_text: null, unit: null,
        ref_low: 37, ref_high: 55, ref_text: null, method: null, flag: "normal",
      },
    });
  });
});
