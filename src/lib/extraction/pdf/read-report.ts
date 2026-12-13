import { MAX_FILE_BYTES } from "@/lib/documents/validation";
import { errorSummary } from "@/lib/security/log";
import { groupLines } from "./layout";
import { readLabReport, type LabReport } from "./lab-report";
import { looksLikePdf, readPdfText } from "./read-pdf";

export type PdfReadError = "notPdf" | "tooLarge" | "unreadable" | "noText" | "noResults" | "tooManyRows";
export type PdfRead = Extract<LabReport, { ok: true }> | { ok: false; error: PdfReadError };

/** Read the results of a lab report PDF on this server: no AI and no external service. */
export async function readReportFromPdf(bytes: Uint8Array, species: string | null): Promise<PdfRead> {
  if (bytes.byteLength > MAX_FILE_BYTES) return { ok: false, error: "tooLarge" };
  if (!looksLikePdf(bytes)) return { ok: false, error: "notPdf" };
  let pieces;
  try {
    pieces = await readPdfText(bytes);
  } catch (error) {
    // Damaged, encrypted or otherwise unreadable files.
    console.error("Failed to read PDF text", errorSummary(error));
    return { ok: false, error: "unreadable" };
  }
  return readLabReport(groupLines(pieces), { species });
}
