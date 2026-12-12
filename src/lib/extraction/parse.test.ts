import { describe, expect, it } from "vitest";
import { MAX_RESULT_ROWS, MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { parseExtraction } from "./parse";

const answer = (results: unknown[], extra: Record<string, unknown> = {}) =>
  JSON.stringify({ sampled_on: "2026-03-02", lab: "Lab Central", results, ...extra });

const row = (patch: Record<string, unknown> = {}) => ({
  panel: "biochemistry",
  analyte: "FAS",
  value: 357,
  unit: "U/l",
  reference: "20 - 155",
  method: null,
  ...patch,
});

describe("parseExtraction", () => {
  it("maps the contract to editable rows", () => {
    expect(parseExtraction(answer([row()]))).toEqual({
      ok: true,
      sampledOn: "2026-03-02",
      lab: "Lab Central",
      rows: [{ panel: "biochemistry", analyte: "FAS", value: "357", unit: "U/l", reference: "20 - 155", method: "" }],
      warnings: [],
    });
  });

  it("tolerates code fences, prose around the JSON and a byte order mark", () => {
    const text = `﻿Aquí está el resultado:\n\n\`\`\`json\n${answer([row()])}\n\`\`\`\n\n¿Necesita algo más?`;
    const parsed = parseExtraction(text);
    expect(parsed.ok && parsed.rows).toHaveLength(1);
  });

  it("tolerates smart quotes and trailing commas", () => {
    const text = `{ “sampled_on”: “2026-03-02”, “lab”: null, “results”: [ { “panel”: “hemogram”, “analyte”: “Hto”, “value”: “45,5”, }, ], }`;
    const parsed = parseExtraction(text);
    expect(parsed.ok && parsed.rows[0]).toMatchObject({ analyte: "Hto", value: "45,5", panel: "hemogram" });
  });

  it("reports missing or broken JSON", () => {
    expect(parseExtraction("")).toEqual({ ok: false, error: "noJson" });
    expect(parseExtraction("No pude leer el archivo.")).toEqual({ ok: false, error: "noJson" });
    expect(parseExtraction('{ "results": [ { "analyte": "A" ')).toEqual({ ok: false, error: "noJson" });
    expect(parseExtraction('{ "results": [ { "analyte": } ] }')).toEqual({ ok: false, error: "invalidJson" });
    expect(parseExtraction('{ "sampled_on": "2026-03-02" }')).toEqual({ ok: false, error: "noResults" });
    expect(parseExtraction(answer([]))).toEqual({ ok: false, error: "noResults" });
    expect(parseExtraction('{ "results": "none" }')).toEqual({ ok: false, error: "noResults" });
  });

  it("keeps numbers given as strings and qualitative values", () => {
    const parsed = parseExtraction(answer([row({ value: "2,5" }), row({ analyte: "Proteínas", panel: "urinalysis", value: "++" }), row({ value: -1.25 })]));
    expect(parsed.ok && parsed.rows.map((item) => item.value)).toEqual(["2,5", "++", "-1.25"]);
  });

  it("resolves unambiguous thousands separators", () => {
    const parsed = parseExtraction(answer([row({ value: "1.234,5" }), row({ value: "1,234.5" }), row({ value: "12.500.000" })]));
    expect(parsed.ok && parsed.rows.map((item) => item.value)).toEqual(["1234.5", "1234.5", "12500000"]);
    expect(parsed.ok && parsed.warnings).toEqual([]);
  });

  it("reads one separator before three digits as a decimal, with a warning", () => {
    const parsed = parseExtraction(answer([row({ analyte: "Densidad", value: "1,032" }), row({ analyte: "GB", value: 2.129 })]));
    expect(parsed.ok && parsed.rows.map((item) => item.value)).toEqual(["1,032", "2.129"]);
    expect(parsed.ok && parsed.warnings).toEqual([
      { code: "ambiguousNumber", row: 1, analyte: "Densidad" },
      { code: "ambiguousNumber", row: 2, analyte: "GB" },
    ]);
  });

  it("falls back to the other panel for unknown codes and accepts Spanish names", () => {
    const parsed = parseExtraction(answer([row({ panel: "Orina" }), row({ panel: "coagulación" }), row({ panel: undefined }), row({ panel: " HEMOGRAMA " })]));
    expect(parsed.ok && parsed.rows.map((item) => item.panel)).toEqual(["urinalysis", "other", "other", "hemogram"]);
    expect(parsed.ok && parsed.warnings).toEqual([
      { code: "unknownPanel", row: 2, analyte: "FAS" },
      { code: "unknownPanel", row: 3, analyte: "FAS" },
    ]);
  });

  it("skips rows without analyte or value and numbers rows as printed", () => {
    const parsed = parseExtraction(answer([row({ analyte: " " }), row({ value: null }), row({ value: "" }), "texto", row({ analyte: "Urea" })]));
    expect(parsed.ok && parsed.rows.map((item) => item.analyte)).toEqual(["Urea"]);
    expect(parsed.ok && parsed.warnings).toEqual([
      { code: "rowSkipped", row: 1 },
      { code: "rowSkipped", row: 2, analyte: "FAS" },
      { code: "rowSkipped", row: 3, analyte: "FAS" },
      { code: "rowSkipped", row: 4 },
    ]);
  });

  it("returns no results when every row was skipped", () => {
    expect(parseExtraction(answer([row({ analyte: "" })]))).toEqual({ ok: false, error: "noResults" });
  });

  it("turns structured references into printed text", () => {
    const parsed = parseExtraction(answer([row({ reference: { low: 5.5, high: 8.5 } }), row({ reference: 65 }), row({ reference: { min: 1 } })]));
    expect(parsed.ok && parsed.rows.map((item) => item.reference)).toEqual(["5.5 - 8.5", "65", ""]);
  });

  it("clips long text with a warning", () => {
    const parsed = parseExtraction(answer([row({ unit: "u".repeat(MAX_RESULT_TEXT + 5) })], { lab: "l".repeat(MAX_RESULT_TEXT + 5) }));
    expect(parsed.ok && parsed.rows[0].unit.length).toBe(MAX_RESULT_TEXT);
    expect(parsed.ok && parsed.lab?.length).toBe(MAX_RESULT_TEXT);
    expect(parsed.ok && parsed.warnings).toEqual([{ code: "textClipped", row: 1, analyte: "FAS" }, { code: "textClipped" }]);
  });

  it("rejects more rows than one save allows", () => {
    const rows = Array.from({ length: MAX_RESULT_ROWS + 1 }, (_, index) => row({ analyte: `A${index}` }));
    expect(parseExtraction(answer(rows))).toEqual({ ok: false, error: "tooManyRows" });
    expect(parseExtraction(answer(rows.slice(1))).ok).toBe(true);
  });

  it("leaves a missing or invalid date for the owner to fill in", () => {
    for (const sampled_on of [undefined, null, "", "2026-02-30", "ayer"]) {
      const parsed = parseExtraction(answer([row()], { sampled_on }));
      expect(parsed.ok && parsed.sampledOn).toBeNull();
      expect(parsed.ok && parsed.warnings).toEqual([{ code: "dateMissing" }]);
    }
  });

  it("reads day-first dates as printed in local reports", () => {
    const parsed = parseExtraction(answer([row()], { sampled_on: "2/3/2026" }));
    expect(parsed.ok && parsed.sampledOn).toBe("2026-03-02");
  });

  it("treats a blank lab as unknown", () => {
    const parsed = parseExtraction(answer([row()], { lab: "  " }));
    expect(parsed.ok && parsed.lab).toBeNull();
  });
});
