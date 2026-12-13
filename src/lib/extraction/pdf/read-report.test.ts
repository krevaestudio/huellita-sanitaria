import { describe, expect, it, vi } from "vitest";
import { MAX_FILE_BYTES } from "@/lib/documents/validation";
import { makePdf } from "./make-pdf.test-helper";
import { readReportFromPdf } from "./read-report";

describe("readReportFromPdf", () => {
  it("reads the results of a text PDF", async () => {
    const pdf = makePdf([
      [40, 760, "Fecha: 02-06-2026"],
      [200, 700, "Resultado"],
      [300, 700, "Referencia"],
      [40, 680, "Urea"],
      [205, 680, "62"],
      [300, 680, "20 - 50"],
    ]);
    expect(await readReportFromPdf(pdf, "dog")).toEqual({
      ok: true,
      sampledOn: "2026-06-02",
      lab: null,
      rows: [{ panel: "other", analyte: "Urea", value: "62", unit: "", reference: "20 - 50", method: "" }],
      warnings: [{ code: "unknownPanel" }],
    });
  });

  it("explains a PDF without text, a file that is not a PDF and a damaged PDF", async () => {
    expect(await readReportFromPdf(makePdf([]), null)).toEqual({ ok: false, error: "noText" });
    expect(await readReportFromPdf(new TextEncoder().encode("\x89PNG"), null)).toEqual({ ok: false, error: "notPdf" });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await readReportFromPdf(new TextEncoder().encode("%PDF-1.4 broken"), null)).toEqual({ ok: false, error: "unreadable" });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("refuses files over the upload limit before reading them", async () => {
    expect(await readReportFromPdf(new Uint8Array(MAX_FILE_BYTES + 1), null)).toEqual({ ok: false, error: "tooLarge" });
  });
});
