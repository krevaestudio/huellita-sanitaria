import type { ResultFlag } from "./flags";
import { parseReferenceText } from "./reference";

type Value = { value_numeric: number | null };
type Referenced = Value & { ref_low: number | null; ref_high: number | null; ref_text: string | null; flag: ResultFlag | null };
type Comparable = Value & { id: string; sampled_on: string; analyte_code: string | null; unit: string | null };

/** How far an out-of-range value is from the limit it crossed; `percent` is relative to that limit. */
export type ReferenceGap = { side: "above" | "below"; amount: number; percent: number | null };
/** Change against an earlier result; `percent` is relative to the earlier value. */
export type Change = { delta: number; percent: number | null };

const decimals = (value: number) => (Number.isInteger(value) ? 0 : (String(value).split(".")[1]?.length ?? 0));

/** `a - b` rounded to the precision of its operands, so 0.9 - 1.2 is -0.3, not -0.29999999999999993. */
function difference(a: number, b: number): number {
  const places = Math.min(Math.max(decimals(a), decimals(b)), 6);
  return Number((a - b).toFixed(places));
}

const relative = (amount: number, base: number) => (base === 0 ? null : Math.round((amount / Math.abs(base)) * 100));

export function referenceGap(row: Referenced): ReferenceGap | null {
  const value = row.value_numeric;
  if (value === null || (row.flag !== "high" && row.flag !== "low")) return null;
  const parsed = row.ref_low === null && row.ref_high === null && row.ref_text ? parseReferenceText(row.ref_text) : null;
  const low = row.ref_low ?? parsed?.low ?? null;
  const high = row.ref_high ?? parsed?.high ?? null;
  if (row.flag === "high" && high !== null) {
    const amount = difference(value, high);
    return { side: "above", amount, percent: relative(amount, high) };
  }
  if (row.flag === "low" && low !== null) {
    const amount = difference(low, value);
    return { side: "below", amount, percent: relative(-amount, low) };
  }
  return null;
}

const unitKey = (unit: string | null) => (unit ?? "").trim().toLowerCase();

/**
 * For each numeric result of `rows`, the latest numeric result in `history` of the same analyte
 * and unit sampled on an earlier day. Values in different units are never compared.
 */
export function previousResults<T extends Comparable>(rows: readonly T[], history: readonly T[]): Map<string, T> {
  const previous = new Map<string, T>();
  for (const row of rows) {
    if (row.value_numeric === null || !row.analyte_code) continue;
    let best: T | null = null;
    for (const candidate of history) {
      if (
        candidate.value_numeric !== null &&
        candidate.analyte_code === row.analyte_code &&
        unitKey(candidate.unit) === unitKey(row.unit) &&
        candidate.sampled_on < row.sampled_on &&
        (!best || candidate.sampled_on > best.sampled_on)
      ) {
        best = candidate;
      }
    }
    if (best) previous.set(row.id, best);
  }
  return previous;
}

export function changeFrom(current: Value, previous: Value): Change | null {
  if (current.value_numeric === null || previous.value_numeric === null) return null;
  const delta = difference(current.value_numeric, previous.value_numeric);
  return { delta, percent: relative(delta, previous.value_numeric) };
}
