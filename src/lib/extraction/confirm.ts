import { isValidIsoDate } from "@/lib/medications/dates";
import { MAX_RESULT_ROWS } from "@/lib/studies/results-form";
import { buildLabRow, clipText, type DraftRow, type LabRow, type LabRowError } from "./rows";

/** What the preview sends after the owner reviewed and edited the extracted rows. */
export type ConfirmedExtraction = { sampled_on: string; lab: string; rows: DraftRow[] };

export type ConfirmError = "invalidPayload" | "sampledOnRequired" | "invalidDate" | "rowsRequired" | "tooManyRows" | LabRowError;

export type ConfirmedRows = { sampled_on: string; lab: string | null; rows: LabRow[] };

const DRAFT_FIELDS = ["panel", "analyte", "value", "unit", "reference", "method"] as const;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Only the draft fields are read, as strings; every stored column is derived again here. */
function toDraft(value: unknown): DraftRow {
  const source = isObject(value) ? value : {};
  return Object.fromEntries(
    DRAFT_FIELDS.map((field) => [field, typeof source[field] === "string" ? source[field] : ""]),
  ) as DraftRow;
}

/** Server-side validation of the confirmed preview; the client's computed values are never trusted. */
export function parseConfirmedExtraction(
  payload: unknown,
): { ok: true; value: ConfirmedRows } | { ok: false; error: ConfirmError; row?: number } {
  if (!isObject(payload) || !Array.isArray(payload.rows)) return { ok: false, error: "invalidPayload" };
  const sampled_on = typeof payload.sampled_on === "string" ? payload.sampled_on.trim() : "";
  if (!sampled_on) return { ok: false, error: "sampledOnRequired" };
  if (!isValidIsoDate(sampled_on)) return { ok: false, error: "invalidDate" };
  if (payload.rows.length === 0) return { ok: false, error: "rowsRequired" };
  if (payload.rows.length > MAX_RESULT_ROWS) return { ok: false, error: "tooManyRows" };

  const rows: LabRow[] = [];
  for (const [index, item] of payload.rows.entries()) {
    const row = buildLabRow(toDraft(item));
    if (!row.ok) return { ok: false, error: row.error, row: index + 1 };
    rows.push(row.value);
  }
  const lab = typeof payload.lab === "string" ? clipText(payload.lab) : "";
  return { ok: true, value: { sampled_on, lab: lab || null, rows } };
}
