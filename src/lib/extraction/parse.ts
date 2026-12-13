import { isValidIsoDate } from "@/lib/medications/dates";
import type { Panel } from "@/lib/studies/panels";
import { MAX_RESULT_ROWS, MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { isPanel, type DraftRow } from "./rows";

export type ExtractionError = "noJson" | "invalidJson" | "noResults" | "tooManyRows";
export type ExtractionWarningCode = "ambiguousNumber" | "unknownPanel" | "rowSkipped" | "textClipped" | "dateMissing" | "referenceProse" | "referenceSpecies";
/** `row` is the 1-based position in the pasted answer, so it matches what the owner sees there. */
export type ExtractionWarning = { code: ExtractionWarningCode; row?: number; analyte?: string };

export type Extraction =
  | { ok: true; sampledOn: string | null; lab: string | null; rows: DraftRow[]; warnings: ExtractionWarning[] }
  | { ok: false; error: ExtractionError };

type Json = Record<string, unknown>;

const PANEL_ALIASES: Record<string, Panel> = {
  hemograma: "hemogram",
  bioquimica: "biochemistry",
  quimica: "biochemistry",
  orina: "urinalysis",
  "analisis de orina": "urinalysis",
  endocrino: "endocrine",
  endocrinologia: "endocrine",
  hormonas: "endocrine",
  otro: "other",
  otros: "other",
};

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Assistants wrap JSON in fences or prose: parse the outermost object, then retry common slips. */
function readJson(text: string): { ok: true; value: unknown } | { ok: false; error: ExtractionError } {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return { ok: false, error: "noJson" };
  const body = text.slice(start, end + 1);
  try {
    return { ok: true, value: JSON.parse(body) };
  } catch {
    const repaired = body.replace(/[“”„‟″]/g, '"').replace(/,(\s*[}\]])/g, "$1");
    try {
      return { ok: true, value: JSON.parse(repaired) };
    } catch {
      return { ok: false, error: "invalidJson" };
    }
  }
}

/** Strings and finite numbers as text; anything else counts as missing. */
function asText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function asReference(value: unknown): string {
  if (isObject(value)) {
    const low = asText(value.low);
    const high = asText(value.high);
    return low && high ? `${low} - ${high}` : "";
  }
  return asText(value);
}

/**
 * Remove thousands separators when the grouping is unambiguous ("1.234,5", "12.500.000").
 * A single separator before exactly three digits ("2.129", "1,032") is read as a decimal,
 * like `parseDecimal` does, and flagged so the owner checks it.
 */
export function normalizeNumber(value: string): { value: string; ambiguous: boolean } {
  if (/^-?\d{1,3}(?:\.\d{3})+,\d+$/.test(value)) return { value: value.replace(/\./g, "").replace(",", "."), ambiguous: false };
  if (/^-?\d{1,3}(?:,\d{3})+\.\d+$/.test(value)) return { value: value.replace(/,/g, ""), ambiguous: false };
  if (/^-?\d{1,3}(?:\.\d{3}){2,}$/.test(value)) return { value: value.replace(/\./g, ""), ambiguous: false };
  if (/^-?\d{1,3}(?:,\d{3}){2,}$/.test(value)) return { value: value.replace(/,/g, ""), ambiguous: false };
  return { value, ambiguous: /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(value) };
}

function toPanel(value: unknown): Panel | null {
  if (typeof value !== "string") return null;
  const key = value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
  if (isPanel(key)) return key;
  return PANEL_ALIASES[key] ?? null;
}

/** ISO dates, an ISO timestamp's date, or day-first dates as printed locally ("2/3/2026"). */
function toIsoDate(value: unknown): string | null {
  const text = asText(value);
  const iso = /^(\d{4}-\d{2}-\d{2})(?:$|T)/.exec(text);
  if (iso) return isValidIsoDate(iso[1]) ? iso[1] : null;
  const local = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  if (!local) return null;
  const date = `${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}`;
  return isValidIsoDate(date) ? date : null;
}

/**
 * Read the JSON answer of the extraction prompt into editable rows. Rows without an analyte
 * or a value are skipped with a warning; a missing date is left for the owner to fill in.
 */
export function parseExtraction(text: string): Extraction {
  const json = readJson(text.replace(/^﻿/, ""));
  if (!json.ok) return json;
  if (!isObject(json.value)) return { ok: false, error: "invalidJson" };
  const results = json.value.results;
  if (!Array.isArray(results)) return { ok: false, error: "noResults" };

  const rows: DraftRow[] = [];
  const warnings: ExtractionWarning[] = [];
  results.forEach((item: unknown, index) => {
    const row = index + 1;
    const analyte = isObject(item) ? asText(item.analyte) : "";
    if (!isObject(item) || !analyte) {
      warnings.push({ code: "rowSkipped", row });
      return;
    }
    const raw = asText(item.value);
    if (!raw) {
      warnings.push({ code: "rowSkipped", row, analyte });
      return;
    }

    const number = normalizeNumber(raw);
    if (number.ambiguous) warnings.push({ code: "ambiguousNumber", row, analyte });
    const panel = toPanel(item.panel);
    if (!panel) warnings.push({ code: "unknownPanel", row, analyte });

    const fields = { analyte, value: number.value, unit: asText(item.unit), reference: asReference(item.reference), method: asText(item.method) };
    if (Object.values(fields).some((field) => field.length > MAX_RESULT_TEXT)) warnings.push({ code: "textClipped", row, analyte });
    const clipped = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.slice(0, MAX_RESULT_TEXT)]));
    rows.push({ panel: panel ?? "other", ...(clipped as typeof fields) });
  });

  if (rows.length === 0) return { ok: false, error: "noResults" };
  if (rows.length > MAX_RESULT_ROWS) return { ok: false, error: "tooManyRows" };

  const lab = asText(json.value.lab);
  if (lab.length > MAX_RESULT_TEXT) warnings.push({ code: "textClipped" });
  const sampledOn = toIsoDate(json.value.sampled_on);
  if (!sampledOn) warnings.push({ code: "dateMissing" });
  return { ok: true, sampledOn, lab: lab.slice(0, MAX_RESULT_TEXT) || null, rows, warnings };
}
