// Lab values arrive as typed by a person reading a report: "357", "1,032", "Negativo", "++".
const NUMBER_RE = /^-?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

/** Parse a number written with a decimal point or a decimal comma; `null` for anything else. */
export function parseDecimal(input: string): number | null {
  const value = input.trim();
  if (!NUMBER_RE.test(value)) return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

export type ResultValue = { value_numeric: number | null; value_text: string | null };

/** Numbers become `value_numeric`; any other non-blank input is kept as qualitative `value_text`. */
export function parseResultValue(input: string): ResultValue | null {
  const value = input.trim();
  if (!value) return null;
  const numeric = parseDecimal(value);
  return numeric === null ? { value_numeric: null, value_text: value } : { value_numeric: numeric, value_text: null };
}
