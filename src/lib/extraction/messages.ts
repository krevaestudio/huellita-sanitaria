import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import type { ConfirmError } from "./confirm";
import type { ExtractionError, ExtractionWarning } from "./parse";
import type { PdfReadError } from "./pdf/read-report";

const x = t.extraction;
const studyErrors = t.studies.errors;

const confirmErrors: Record<ConfirmError, string> = {
  invalidPayload: x.saveErrors.invalidPayload,
  invalidPanel: x.saveErrors.invalidPanel,
  sampledOnRequired: studyErrors.sampledOnRequired,
  invalidDate: studyErrors.invalidDate,
  rowsRequired: studyErrors.rowsRequired,
  tooManyRows: studyErrors.tooManyRows,
  analyteRequired: studyErrors.analyteRequired,
  valueRequired: studyErrors.valueRequired,
};

export function extractionErrorMessage(error: ExtractionError): string {
  return x.errors[error];
}

export function pdfErrorMessage(error: PdfReadError): string {
  return x.pdf.errors[error];
}

/** Same wording on the client pre-check and in the server action. */
export function confirmErrorMessage(error: ConfirmError, row?: number): string {
  const message = confirmErrors[error];
  return row ? fill(studyErrors.rowError, { row, message }) : message;
}

export function warningMessage({ code, row, analyte }: ExtractionWarning): string {
  const message = x.warnings[code];
  if (row && analyte) return fill(x.warningRowAnalyte, { row, analyte, message });
  if (row) return fill(studyErrors.rowError, { row, message });
  return message;
}

export function savedMessage(count: number): string {
  return count === 1 ? x.savedOne : fill(x.saved, { count });
}
