import { isValidIsoDate } from "@/lib/medications/dates";
import type { Panel } from "@/lib/studies/panels";
import { MAX_RESULT_ROWS, MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { normalizeNumber, type ExtractionWarning } from "../parse";
import type { DraftRow } from "../rows";
import type { Cell, Line } from "./layout";

export type LabReportError = "noText" | "noResults" | "tooManyRows";

export type LabReport =
  | { ok: true; sampledOn: string | null; lab: string | null; rows: DraftRow[]; warnings: ExtractionWarning[] }
  | { ok: false; error: LabReportError };

/** The pet's species (as stored in `pets.species`) picks a reference when a report prints one per species. */
export type LabReportOptions = { species?: string | null };

type Role = "result" | "unit" | "reference" | "method";
type Column = { role: Role; x: number; end: number };
type Draft = { panel: Panel | null; analyte: string; value: string; unit: string; method: string; references: string[] };

const ROLE_PATTERNS: [Role, RegExp][] = [
  ["result", /^(?:resultados?|valor(?:es)?(?: obtenidos?)?)\s*:?$/i],
  ["unit", /^unidad(?:es)?\s*:?$/i],
  ["reference", /^(?:(?:valores?|rangos?|intervalos?)\s+(?:normales\s+)?de\s+)?referencias?\s*:?$/i],
  ["method", /^m[eé]todos?\s*:?$/i],
];
// First-column titles of a table header ("Prestación:"), not section names.
const NAME_HEADER = /^(?:prestaci[oó]n|an[aá]lisis|determinaci[oó]n|estudio|par[aá]metro|prueba|analito)e?s?\s*:?$/i;
// Sections after which the text is commentary, not results.
const STOP_SECTION = /^(?:observaci|nota|comentario|interpretaci|conclusi|diagn[oó]stico)/i;
const FOOTER = /^(?:hoja|p[aá]gina)\b/i;
const RESULTS_MARKER = /^resultados?\s*:?$/i;
const VALUE_WITH_UNIT = /^(-?\d[\d.,]*\d|\d)\s*([\p{L}%/µμ°][^\s]*)$/u;
const SPECIES_LINE = /^(\p{L}+)\s*:\s*\S/u;
const SPECIES_WORDS: Record<string, RegExp> = { dog: /^(?:canin|perr)/i, cat: /^(?:felin|gat)/i };
// Right-aligned numbers may start a little before their column header.
const NEAR_COLUMN = 20;

function plain(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Panel named by a section title, a study name or the sample type; `null` when unknown. */
export function sectionPanel(title: string): Panel | null {
  const text = plain(title);
  if (/hemograma|formula leucocitaria|hematolog|leucograma|eritrograma|serie (?:roja|blanca)/.test(text)) return "hemogram";
  if (/cortisol|hormon|endocrin|tiroid|\bt4\b|\btsh\b|insulina|progesterona/.test(text)) return "endocrine";
  if (/orina|urin|proteinuria|sedimento/.test(text)) return "urinalysis";
  if (/quimica|enzimolog|ionograma|electrolit|mineral|perfil|lipid|hepatic|renal/.test(text)) return "biochemistry";
  return null;
}

const lineText = (line: Line) => line.cells.map((cell) => cell.text).join(" ");
const startsUpper = (text: string) => /^\p{Lu}/u.test(text);
const startsLower = (text: string) => /^\p{Ll}/u.test(text);

function headerColumns(line: Line): { columns: Column[]; title: string | null } | null {
  const columns: Column[] = [];
  const others: Cell[] = [];
  for (const cell of line.cells) {
    const role = ROLE_PATTERNS.find(([, pattern]) => pattern.test(cell.text))?.[0];
    if (role) columns.push({ role, x: cell.x, end: cell.end });
    else others.push(cell);
  }
  const roles = new Set(columns.map((column) => column.role));
  if (!roles.has("reference") || (roles.size === 1 && others.length > 1)) return null;
  const firstColumn = Math.min(...columns.map((column) => column.x));
  if (others.some((cell) => cell.x >= firstColumn)) return null;
  const title = others.find((cell) => !NAME_HEADER.test(cell.text))?.text ?? null;
  return { columns, title };
}

/** Split a table row into its name and the text under each column header. */
function splitRow(line: Line, columns: Column[]) {
  const resultColumn = columns.find((column) => column.role === "result");
  const firstColumn = Math.min(...columns.map((column) => column.x));
  const [first, ...rest] = line.cells;
  const hasName = first.end <= (resultColumn ?? { x: firstColumn }).x + 2 && first.x < firstColumn - 4;
  const name = hasName ? first.text : "";
  const fields: Record<Role, string[]> = { result: [], unit: [], reference: [], method: [] };
  let stray = false;
  const byStart = [...columns].sort((a, b) => b.x - a.x);
  for (const cell of hasName ? rest : line.cells) {
    // A cell belongs to the column it starts in; numbers may start a little before their header.
    const column = byStart.find((candidate) => candidate.x <= cell.x + NEAR_COLUMN);
    if (column) fields[column.role].push(cell.text);
    else if (!resultColumn && fields.result.length === 0) fields.result.push(cell.text);
    // Anything else left of the first column (the percentage beside a count) is not a result.
    else stray = true;
  }
  const join = (role: Role) => fields[role].join(" ").trim();
  return { name, stray, result: join("result"), unit: join("unit"), reference: join("reference"), method: join("method") };
}

function sentenceCase(text: string): string {
  const lower = text.toLocaleLowerCase("es");
  return lower.charAt(0).toLocaleUpperCase("es") + lower.slice(1);
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DATE = String.raw`(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})|(\d{1,2})\s+(?:de\s+)?(\p{L}+)\s*,?\s+(?:de\s+)?(\d{4})`;
const LABELED_DATE = new RegExp(String.raw`fecha\s*(?:de\s+)?([\p{L}\s]*?)\s*:?\s*(?:${DATE})`, "giu");

function isoDate(day: string, month: string | number, year: string): string | null {
  const date = `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
  return isValidIsoDate(date) ? date : null;
}

/** The sample date: intake or sampling dates win over a plain "Fecha:", which wins over the report date. */
function findSampleDate(lines: Line[]): string | null {
  let best: { rank: number; date: string } | null = null;
  for (const line of lines) {
    for (const match of lineText(line).matchAll(LABELED_DATE)) {
      const label = plain(match[1]);
      const rank = /informe|emision|impresion|entrega|validacion/.test(label) ? 0 : /ingreso|recepcion|toma|extraccion|muestra|recoleccion/.test(label) ? 2 : 1;
      const month = match[2] ? null : MONTHS.indexOf(plain(match[6])) + 1;
      const date = match[2] ? isoDate(match[2], match[3], match[4]) : month ? isoDate(match[5], month, match[7]) : null;
      if (date && (!best || rank > best.rank)) best = { rank, date };
    }
  }
  return best?.date ?? null;
}

/** Decimal mark the report uses for unambiguous numbers ("13.7", "0,9"), if it uses only one. */
function decimalMark(texts: string[]): "." | "," | null {
  const all = texts.join(" ");
  const points = all.match(/\d\.\d{1,2}(?!\d)/g)?.length ?? 0;
  const commas = all.match(/\d,\d{1,2}(?!\d)/g)?.length ?? 0;
  if (points > commas) return ".";
  if (commas > points) return ",";
  return null;
}

/**
 * Remove thousands separators from the numbers inside a printed reference ("150.000 - 500.000"),
 * using the same rule as values, so the app reads the limits the report means.
 */
function normalizeGroups(text: string, mark: "." | "," | null): string {
  return text.replace(/(?<![\d.,])\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?(?![\d.,]*\d)/g, (token) => {
    const number = normalizeNumber(token);
    if (!number.ambiguous) return number.value;
    const separator = token.includes(",") ? "," : ".";
    return mark && separator !== mark ? token.replace(separator, "") : token;
  });
}

function pickReference(references: string[], species: string | null | undefined): { text: string; warning: ExtractionWarning["code"] | null } {
  const lines = references.map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return { text: "", warning: null };
  const labels = lines.map((line) => SPECIES_LINE.exec(line)?.[1] ?? "");
  const perSpecies = lines.length > 1 && labels.every((label) => Object.values(SPECIES_WORDS).some((pattern) => pattern.test(label)));
  if (perSpecies) {
    const pattern = species ? SPECIES_WORDS[species] : undefined;
    const match = pattern ? lines.find((_, index) => pattern.test(labels[index])) : undefined;
    return match ? { text: match, warning: null } : { text: lines.join("; "), warning: "referenceSpecies" };
  }
  if (lines.length > 1 || lines[0].endsWith(":")) return { text: "", warning: "referenceProse" };
  return { text: lines[0], warning: null };
}

/** "Name: value" lines after a "RESULTADOS:" marker; lines ending in ":" name a subsection. */
function readLabelLine(text: string): { name: string; value: string } | null {
  const match = /^(\p{L}[\p{L}\p{M}\s.()/-]{0,40}?)\s*:\s*(.*)$/u.exec(text);
  if (!match) return null;
  return { name: match[1].trim(), value: match[2].trim().replace(/(?<=[\p{L})])\.$/u, "") };
}

/**
 * Read the results of a lab report from its text lines: tables headed by result/unit/reference/
 * method columns, tables headed only by the reference column, and "Name: value" lists. Values
 * and references are copied as printed; the app's own rules compute the flags afterwards.
 */
export function readLabReport(lines: Line[], options: LabReportOptions): LabReport {
  if (lines.length === 0) return { ok: false, error: "noText" };

  const drafts: Draft[] = [];
  const warnings: ExtractionWarning[] = [];
  const samplePanel = lines.map((line) => /muestra[^:]*:\s*(.+)$/i.exec(lineText(line))?.[1]).find((text) => text && sectionPanel(text));
  let section: { title: string; panel: Panel | null } = { title: "", panel: samplePanel ? sectionPanel(samplePanel) : null };
  let columns: Column[] | null = null;
  let labelList = false;
  let lab: string | null = null;
  let started = false;

  const setSection = (title: string) => {
    if (STOP_SECTION.test(title)) {
      columns = null;
      labelList = false;
      return;
    }
    section = { title, panel: sectionPanel(title) ?? section.panel };
  };

  for (const line of lines) {
    const text = lineText(line);
    if (FOOTER.test(text)) continue;
    const header = headerColumns(line);
    if (header) {
      columns = header.columns;
      labelList = false;
      started = true;
      if (header.title) setSection(header.title);
      continue;
    }
    const single = line.cells.length === 1 ? line.cells[0] : null;
    if (!started && !lab) lab = line.cells.find((cell) => /^laboratorio\s+\S/i.test(cell.text) && cell.text.length <= 60)?.text ?? null;

    if (!columns && single && RESULTS_MARKER.test(single.text)) {
      labelList = true;
      started = true;
      continue;
    }
    if (labelList && single) {
      const entry = readLabelLine(single.text);
      if (!entry) continue;
      if (entry.value) drafts.push({ panel: section.panel, analyte: entry.name, value: entry.value, unit: "", method: "", references: [] });
      else setSection(entry.name);
      continue;
    }
    if (!columns) {
      if (single && startsUpper(single.text) && STOP_SECTION.test(single.text)) setSection(single.text);
      else if (single && startsUpper(single.text) && sectionPanel(single.text)) setSection(single.text);
      continue;
    }

    if (single && startsUpper(single.text) && single.x < Math.min(...columns.map((column) => column.x)) - 4) {
      setSection(single.text);
      continue;
    }
    const row = splitRow(line, columns);
    const previous = drafts.at(-1);
    if (!row.result) {
      if (previous && !row.stray && (!row.name || startsLower(row.name))) {
        if (row.name) previous.analyte = `${previous.analyte} ${row.name}`;
        if (row.reference) previous.references.push(row.reference);
      }
      continue;
    }
    if (!row.name || !/^\p{L}/u.test(row.name)) continue;
    const analyte = RESULTS_MARKER.test(row.name) ? (section.title ? sentenceCase(section.title) : "") : row.name;
    if (!analyte) continue;
    let { result: value, unit } = row;
    const split = unit ? null : VALUE_WITH_UNIT.exec(value);
    if (split) [value, unit] = [split[1], split[2]];
    drafts.push({ panel: section.panel, analyte, value, unit, method: row.method === "-" ? "" : row.method, references: row.reference ? [row.reference] : [] });
  }

  if (drafts.length === 0) return { ok: false, error: "noResults" };
  if (drafts.length > MAX_RESULT_ROWS) return { ok: false, error: "tooManyRows" };

  const mark = decimalMark(drafts.flatMap((draft) => [draft.value, ...draft.references]));
  let unknownPanel = false;
  let clipped = false;
  const rows = drafts.map((draft, index): DraftRow => {
    const row = index + 1;
    const analyte = draft.analyte.replace(/\s+/g, " ").trim();
    let value = draft.value;
    const number = normalizeNumber(value);
    if (number.ambiguous) {
      const separator = value.includes(",") ? "," : ".";
      if (!mark) warnings.push({ code: "ambiguousNumber", row, analyte });
      else if (separator !== mark) value = value.replace(separator, "");
    } else {
      value = number.value;
    }
    const reference = pickReference(draft.references.map((line) => normalizeGroups(line, mark)), options.species);
    if (reference.warning) warnings.push({ code: reference.warning, row, analyte });
    if (!draft.panel) unknownPanel = true;
    const fields = { analyte, value, unit: draft.unit, reference: reference.text, method: draft.method };
    if (Object.values(fields).some((field) => field.length > MAX_RESULT_TEXT)) clipped = true;
    const short = Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, field.slice(0, MAX_RESULT_TEXT)])) as typeof fields;
    return { panel: draft.panel ?? "other", ...short };
  });

  if (unknownPanel) warnings.push({ code: "unknownPanel" });
  if (clipped) warnings.push({ code: "textClipped" });
  const sampledOn = findSampleDate(lines);
  if (!sampledOn) warnings.push({ code: "dateMissing" });
  return { ok: true, sampledOn, lab: lab?.slice(0, MAX_RESULT_TEXT) ?? null, rows, warnings };
}
