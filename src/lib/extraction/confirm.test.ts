import { describe, expect, it } from "vitest";
import { MAX_RESULT_ROWS, MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { parseConfirmedExtraction } from "./confirm";

const row = (patch: Record<string, unknown> = {}) => ({
  panel: "urinalysis",
  analyte: "Leucocitos",
  value: "2",
  unit: "/campo",
  reference: "0 - 5",
  method: "",
  ...patch,
});
const payload = (patch: Record<string, unknown> = {}) => ({ sampled_on: "2026-03-02", lab: " Lab Central ", rows: [row()], ...patch });

describe("parseConfirmedExtraction", () => {
  it("rebuilds every stored column on the server", () => {
    expect(parseConfirmedExtraction(payload())).toEqual({
      ok: true,
      value: {
        sampled_on: "2026-03-02",
        lab: "Lab Central",
        rows: [
          {
            panel: "urinalysis",
            analyte: "Leucocitos",
            analyte_code: "urine_wbc",
            value_numeric: 2,
            value_text: null,
            unit: "/campo",
            ref_low: 0,
            ref_high: 5,
            ref_text: "0 - 5",
            method: null,
            flag: "normal",
          },
        ],
      },
    });
  });

  it("ignores client-computed columns", () => {
    const result = parseConfirmedExtraction(payload({ rows: [row({ value: "9", flag: "normal", analyte_code: "wbc", pet_id: "x" })] }));
    expect(result.ok && result.value.rows[0]).toMatchObject({ flag: "high", analyte_code: "urine_wbc" });
    expect(result.ok && result.value.rows[0]).not.toHaveProperty("pet_id");
  });

  it("treats a blank lab as unknown and clips it", () => {
    expect(parseConfirmedExtraction(payload({ lab: "" }))).toMatchObject({ ok: true, value: { lab: null } });
    const result = parseConfirmedExtraction(payload({ lab: "l".repeat(MAX_RESULT_TEXT + 1) }));
    expect(result.ok && result.value.lab?.length).toBe(MAX_RESULT_TEXT);
  });

  it("requires a valid sample date", () => {
    expect(parseConfirmedExtraction(payload({ sampled_on: "" }))).toEqual({ ok: false, error: "sampledOnRequired" });
    expect(parseConfirmedExtraction(payload({ sampled_on: "2026-02-30" }))).toEqual({ ok: false, error: "invalidDate" });
  });

  it("rejects malformed payloads", () => {
    for (const bad of [null, "text", [], { sampled_on: "2026-03-02" }, payload({ rows: "x" })]) {
      expect(parseConfirmedExtraction(bad)).toEqual({ ok: false, error: "invalidPayload" });
    }
  });

  it("bounds the number of rows", () => {
    expect(parseConfirmedExtraction(payload({ rows: [] }))).toEqual({ ok: false, error: "rowsRequired" });
    const many = Array.from({ length: MAX_RESULT_ROWS + 1 }, () => row());
    expect(parseConfirmedExtraction(payload({ rows: many }))).toEqual({ ok: false, error: "tooManyRows" });
  });

  it("names the first invalid row (1-based)", () => {
    expect(parseConfirmedExtraction(payload({ rows: [row(), row({ analyte: " " })] }))).toEqual({ ok: false, error: "analyteRequired", row: 2 });
    expect(parseConfirmedExtraction(payload({ rows: [row({ value: 5 })] }))).toEqual({ ok: false, error: "valueRequired", row: 1 });
    expect(parseConfirmedExtraction(payload({ rows: [row({ panel: "blood" })] }))).toEqual({ ok: false, error: "invalidPanel", row: 1 });
    expect(parseConfirmedExtraction(payload({ rows: [null] }))).toEqual({ ok: false, error: "invalidPanel", row: 1 });
  });
});
