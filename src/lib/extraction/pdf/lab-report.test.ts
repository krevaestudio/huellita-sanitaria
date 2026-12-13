import { describe, expect, it } from "vitest";
import type { Line } from "./layout";
import { readLabReport, type LabReport } from "./lab-report";
import cortisol from "./fixtures/lab-cortisol.json";
import dexamethasone from "./fixtures/lab-dexamethasone.json";
import ionogram from "./fixtures/lab-ionogram.json";
import table from "./fixtures/lab-table.json";
import table2 from "./fixtures/lab-table-2.json";
import urineLines from "./fixtures/lab-urine-lines.json";
import urineRatios from "./fixtures/lab-urine-ratios.json";

// Fixtures: text lines of real lab reports as pdf.js reads them, with personal data replaced.

function read(lines: unknown, species?: string): Extract<LabReport, { ok: true }> {
  const report = readLabReport(lines as Line[], { species });
  if (!report.ok) throw new Error(`expected rows, got ${report.error}`);
  return report;
}

const row = (report: Extract<LabReport, { ok: true }>, analyte: string) => {
  const found = report.rows.find((r) => r.analyte === analyte);
  if (!found) throw new Error(`no row ${analyte}: ${report.rows.map((r) => r.analyte).join(", ")}`);
  return found;
};

describe("readLabReport: table with result, unit, reference and method columns", () => {
  const report = read(table, "dog");

  it("reads every result row, in order, and the intake date", () => {
    expect(report.sampledOn).toBe("2026-06-02");
    expect(report.rows.map((r) => r.analyte)).toEqual([
      "Eritrocitos", "Hemoglobina", "Hematocrito", "V.C.M.", "H.C.M.", "C.H.C.M.", "Plaquetas", "Leucocitos",
      "Neutrófilos en banda", "Neutrófilos segmentados", "Linfocitos", "Eosinófilos", "Monocitos", "Basófilos",
      "Urea", "Creatinina", "Glucemia", "Bilirrubina Total", "Bilirrubina Directa", "Bilirrubina Indirecta",
      "GPT/ALT", "GOT/AST", "FAS", "G.G.T.", "Amilasa", "Colesterol", "Triglicéridos",
    ]);
  });

  it("splits the columns and maps sections to panels", () => {
    expect(row(report, "Eritrocitos")).toEqual({
      panel: "hemogram", analyte: "Eritrocitos", value: "5880000", unit: "/ul", reference: "5500000 - 8500000", method: "",
    });
    expect(row(report, "Urea")).toEqual({
      panel: "biochemistry", analyte: "Urea", value: "31", unit: "mg/dl", reference: "20 - 50", method: "Enzimático UV",
    });
    expect(row(report, "FAS").panel).toBe("biochemistry");
  });

  it("keeps the absolute count of the leukocyte formula, not the percentage", () => {
    expect(row(report, "Neutrófilos en banda")).toMatchObject({ panel: "hemogram", value: "356", unit: "/ul", reference: "0 - 300" });
  });

  it("reads a thousands separator by the report's decimal convention", () => {
    // The report writes decimals with a point (13.7, 0.9), so "2,129" is two thousand.
    expect(row(report, "Amilasa").value).toBe("2129");
    expect(report.warnings).toEqual([]);
  });

  it("ignores observations, notes and page footers", () => {
    expect(report.rows.some((r) => /Plaquetas agregadas|Hoja|NOTA/.test(r.analyte))).toBe(false);
  });
});

describe("readLabReport: second report of the same lab", () => {
  it("reads it the same way", () => {
    const report = read(table2, "dog");
    expect(report.sampledOn).toBe("2026-10-14");
    expect(report.rows.length).toBeGreaterThan(20);
    expect(row(report, "Eritrocitos")).toMatchObject({ value: "5720000", unit: "/ul", reference: "5500000 - 8500000" });
    expect(report.rows.every((r) => r.value !== "" && r.analyte !== "")).toBe(true);
  });
});

describe("readLabReport: value with unit, 'De X a Y' and 'Hasta' references, wrapped names", () => {
  const report = read(urineRatios, "dog");

  it("reads the date and every row of the three sections", () => {
    expect(report.sampledOn).toBe("2026-08-19");
    expect(report.rows.map((r) => r.analyte)).toEqual([
      "Cortisol Libre Urinario", "Creatininuria espontanea", "Relacion cortisol/creatinina",
      "Relación proteinuria/creatinuria", "Proteinuria espontanea", "Creatininuria espontanea",
      "Color", "pH", "Densidad", "Glucosuria", "Proteinuria", "Hemoglobinuria", "Cetonuria", "Bilirrubinuria",
      "Leucocitos", "Piocitos", "Hematíes", "Bacterias", "Levadauras", "Células epiteliales escamosas",
    ]);
  });

  it("splits the unit from the value and keeps the printed reference", () => {
    expect(row(report, "Cortisol Libre Urinario")).toEqual({
      panel: "endocrine", analyte: "Cortisol Libre Urinario", value: "3.80", unit: "μg/dL",
      reference: "De 1.00 a 20 ug/dL", method: "Bioquimioluminiscencia",
    });
    expect(row(report, "Relación proteinuria/creatinuria")).toMatchObject({ panel: "urinalysis", value: "14.49", reference: "Hasta 0.50", method: "" });
  });

  it("keeps qualitative results as text", () => {
    expect(row(report, "Color")).toMatchObject({ panel: "urinalysis", value: "Amarillo claro", unit: "", method: "Reflectancia – Labumat" });
    expect(row(report, "Hematíes").value).toBe("Regular cantidad (6 a 10 por campo)");
  });

  it("reads 1.008 as a decimal when the report writes decimals with a point", () => {
    expect(row(report, "Densidad").value).toBe("1.008");
  });

  it("leaves an explanatory reference out and says so", () => {
    expect(row(report, "Relacion cortisol/creatinina")).toMatchObject({ value: "487", reference: "" });
    expect(report.warnings).toEqual([{ code: "referenceProse", row: 3, analyte: "Relacion cortisol/creatinina" }]);
  });
});

describe("readLabReport: a single result named by its section", () => {
  it("names the 'Resultado:' row after the section and picks the reference for the species", () => {
    const dog = read(cortisol, "dog");
    expect(dog.sampledOn).toBe("2026-07-29");
    expect(dog.rows).toEqual([
      { panel: "endocrine", analyte: "Cortisol", value: "3,70", unit: "μg/dL", reference: "Canino: 0.6-6 μg/dL", method: "Bioquimioluminiscencia" },
    ]);
    expect(read(cortisol, "cat").rows[0].reference).toBe("Felino: 0.5-3.5 μg/dL");
  });

  it("keeps both species references when the pet's species is not among them", () => {
    expect(read(cortisol, "bird").rows[0].reference).toBe("Canino: 0.6-6 μg/dL; Felino: 0.5-3.5 μg/dL");
  });

  it("does not use an interpretation text as a reference", () => {
    const report = read(dexamethasone, "dog");
    expect(report.rows).toEqual([
      {
        panel: "endocrine", analyte: "Cortisol post dexametasona (post 4hs)", value: "1,00", unit: "μg/dL",
        reference: "", method: "CMIA - Quimioluminiscencia",
      },
    ]);
    expect(report.warnings).toEqual([{ code: "referenceProse", row: 1, analyte: "Cortisol post dexametasona (post 4hs)" }]);
  });
});

describe("readLabReport: value with unit and a dash range, written date", () => {
  it("reads sections, values and the written date", () => {
    const report = read(ionogram, "dog");
    expect(report.sampledOn).toBe("2026-10-15");
    expect(report.lab).toBe("Laboratorio Ejemplo");
    expect(report.rows).toEqual([
      { panel: "biochemistry", analyte: "Sodio", value: "142.7", unit: "meq/l", reference: "140–155 meq/l", method: "" },
      { panel: "biochemistry", analyte: "Potasio", value: "4.84", unit: "meq/l", reference: "3,8–5,8 meq/l", method: "" },
      { panel: "biochemistry", analyte: "Cloro", value: "117.2", unit: "meq/l", reference: "105–129 meq/l", method: "" },
      { panel: "endocrine", analyte: "T4 libre", value: "1.55", unit: "ng/dl", reference: "0.8–1,8 ng/dl", method: "" },
    ]);
  });
});

describe("readLabReport: 'Name: value' lines", () => {
  const report = read(urineLines, "dog");

  it("reads the results after the RESULTADOS marker, not the header fields", () => {
    expect(report.sampledOn).toBe("2026-10-14");
    expect(report.rows.map((r) => [r.analyte, r.value])).toEqual([
      ["Aspecto", "Límpido"], ["Color", "Amarillo claro"], ["Densidad", "1.010"], ["PH", "7"],
      ["Proteínas", "Negativo"], ["Glucosa", "Negativo"], ["Pigmentos Biliares", "Negativo"], ["Sangre Oculta", "++"],
      ["Nitritos", "Negativo"], ["Leucocitos", "Negativo"], ["Urobilinógeno", "Negativo"], ["Cuerpos cetónicos", "Negativo"],
    ]);
    expect(report.rows.every((r) => r.panel === "urinalysis")).toBe(true);
  });

  it("flags 1.010 when the report shows no decimal convention", () => {
    expect(report.warnings).toEqual([{ code: "ambiguousNumber", row: 3, analyte: "Densidad" }]);
  });
});

describe("readLabReport: thousands separators in references", () => {
  it("normalizes reference numbers with the same rule as the value", () => {
    const cells = (y: number, texts: [number, string][]) => ({ page: 1, y, cells: texts.map(([x, text]) => ({ x, end: x + 40, text })) });
    const lines: Line[] = [
      cells(720, [[40, "Fecha: 02-06-2026"]]),
      cells(700, [[100, "Resultado"], [200, "Referencia"]]),
      cells(680, [[10, "Plaquetas"], [100, "250.000"], [200, "150.000 - 500.000"]]),
      cells(660, [[10, "Eritrocitos"], [100, "5.880.000"], [200, "5.500.000 - 8.500.000"]]),
      cells(640, [[10, "Creatinina"], [100, "1,2"], [200, "0,5 - 1,5"]]),
    ];
    const report = read(lines);
    expect(report.rows.map((r) => [r.value, r.reference])).toEqual([
      ["250000", "150000 - 500000"],
      ["5880000", "5500000 - 8500000"],
      ["1,2", "0,5 - 1,5"],
    ]);
  });
});

describe("readLabReport: no usable text", () => {
  it("reports a PDF without text (a scan)", () => {
    expect(readLabReport([], {})).toEqual({ ok: false, error: "noText" });
  });

  it("reports text without results", () => {
    const lines: Line[] = [{ page: 1, y: 700, cells: [{ x: 10, end: 200, text: "Receta: amoxicilina cada 12 horas" }] }];
    expect(readLabReport(lines, {})).toEqual({ ok: false, error: "noResults" });
  });

  it("flags a missing date", () => {
    const lines: Line[] = [
      { page: 1, y: 700, cells: [{ x: 95, end: 140, text: "Resultado" }, { x: 200, end: 260, text: "Referencia" }] },
      { page: 1, y: 680, cells: [{ x: 10, end: 60, text: "Urea" }, { x: 100, end: 120, text: "31" }, { x: 200, end: 240, text: "20 - 50" }] },
    ];
    const report = read(lines);
    expect(report.sampledOn).toBeNull();
    expect(report.rows).toEqual([{ panel: "other", analyte: "Urea", value: "31", unit: "", reference: "20 - 50", method: "" }]);
    expect(report.warnings).toEqual([{ code: "unknownPanel" }, { code: "dateMissing" }]);
  });
});
