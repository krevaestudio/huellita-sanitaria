import { isUuid } from "@/lib/documents/metadata";
import { isValidIsoDate } from "@/lib/medications/dates";
import { computeFlag, type ResultFlag } from "./flags";
import { analyteCode, slugify } from "./normalize";
import { parseDecimal, parseResultValue } from "./values";

export const MAX_RESULT_TEXT = 200;
export const MAX_RESULT_ROWS = 100;

/** Field names repeated once per row in the results entry form. */
export const ROW_FIELDS = ["analyte", "analyte_code", "value", "unit", "ref_low", "ref_high", "ref_text", "method", "manual_flag"] as const;
type RowField = (typeof ROW_FIELDS)[number];
type RawRow = Record<RowField, string>;

export type ResultRowInput = {
  analyte: string;
  analyte_code: string | null;
  value_numeric: number | null;
  value_text: string | null;
  unit: string | null;
  ref_low: number | null;
  ref_high: number | null;
  ref_text: string | null;
  method: string | null;
  flag: ResultFlag | null;
};

export type SampleInput = { sampled_on: string; lab: string | null; panel: string | null };

export type ResultFormError =
  | "documentRequired"
  | "invalidDocument"
  | "sampledOnRequired"
  | "invalidDate"
  | "rowsRequired"
  | "tooManyRows"
  | "analyteRequired"
  | "valueRequired"
  | "invalidReference";

type Parsed<T> = { ok: true; value: T } | { ok: false; error: ResultFormError; row?: number };

const clip = (value: string) => value.trim().slice(0, MAX_RESULT_TEXT);

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseSample(data: FormData): Parsed<SampleInput> {
  const sampled_on = text(data, "sampled_on");
  if (!sampled_on) return { ok: false, error: "sampledOnRequired" };
  if (!isValidIsoDate(sampled_on)) return { ok: false, error: "invalidDate" };
  return { ok: true, value: { sampled_on, lab: clip(text(data, "lab")) || null, panel: clip(text(data, "panel")) || null } };
}

function optionalNumber(input: string): number | null | undefined {
  if (!input.trim()) return null;
  return parseDecimal(input) ?? undefined;
}

function isBlankRow(raw: RawRow): boolean {
  return ROW_FIELDS.every((field) => field === "manual_flag" || !raw[field].trim());
}

function buildRow(raw: RawRow, panel: string | null): Parsed<ResultRowInput> {
  const analyte = clip(raw.analyte);
  if (!analyte) return { ok: false, error: "analyteRequired" };
  const value = parseResultValue(raw.value.slice(0, MAX_RESULT_TEXT));
  if (!value) return { ok: false, error: "valueRequired" };

  const ref_low = optionalNumber(raw.ref_low);
  const ref_high = optionalNumber(raw.ref_high);
  if (ref_low === undefined || ref_high === undefined) return { ok: false, error: "invalidReference" };
  if (ref_low !== null && ref_high !== null && ref_low > ref_high) return { ok: false, error: "invalidReference" };

  const ref_text = clip(raw.ref_text) || null;
  const code = slugify(raw.analyte_code) || analyteCode(analyte, panel);
  return {
    ok: true,
    value: {
      analyte,
      analyte_code: code || null,
      ...value,
      unit: clip(raw.unit) || null,
      ref_low,
      ref_high,
      ref_text,
      method: clip(raw.method) || null,
      flag: computeFlag({ ...value, ref_low, ref_high, ref_text }, raw.manual_flag),
    },
  };
}

/** All rows of one lab report; blank rows are skipped and errors name the 1-based row. */
export function parseResultBatch(data: FormData): Parsed<(ResultRowInput & SampleInput & { document_id: string })[]> {
  const document_id = text(data, "document_id");
  if (!document_id) return { ok: false, error: "documentRequired" };
  if (!isUuid(document_id)) return { ok: false, error: "invalidDocument" };
  const sample = parseSample(data);
  if (!sample.ok) return sample;

  const columns = Object.fromEntries(
    ROW_FIELDS.map((field) => [field, data.getAll(field).map((value) => (typeof value === "string" ? value : ""))]),
  ) as Record<RowField, string[]>;
  const count = Math.max(...ROW_FIELDS.map((field) => columns[field].length));

  const rows: (ResultRowInput & SampleInput & { document_id: string })[] = [];
  for (let index = 0; index < count; index++) {
    const raw = Object.fromEntries(ROW_FIELDS.map((field) => [field, columns[field][index] ?? ""])) as RawRow;
    if (isBlankRow(raw)) continue;
    const row = buildRow(raw, sample.value.panel);
    if (!row.ok) return { ...row, row: index + 1 };
    rows.push({ document_id, ...sample.value, ...row.value });
  }
  if (rows.length === 0) return { ok: false, error: "rowsRequired" };
  if (rows.length > MAX_RESULT_ROWS) return { ok: false, error: "tooManyRows" };
  return { ok: true, value: rows };
}

/** One result row edited on its own (the document stays unchanged). */
export function parseResultRow(data: FormData): Parsed<ResultRowInput & SampleInput> {
  const sample = parseSample(data);
  if (!sample.ok) return sample;
  const raw = Object.fromEntries(ROW_FIELDS.map((field) => [field, text(data, field)])) as RawRow;
  const row = buildRow(raw, sample.value.panel);
  if (!row.ok) return row;
  return { ok: true, value: { ...sample.value, ...row.value } };
}
