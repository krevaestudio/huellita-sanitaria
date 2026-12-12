import { parseDecimal } from "./values";

export type ReferenceBounds = {
  low: number | null;
  high: number | null;
  lowInclusive: boolean;
  highInclusive: boolean;
};

const NUM = String.raw`-?(?:\d+(?:[.,]\d+)?|[.,]\d+)`;
const COMPARATOR_RE = new RegExp(String.raw`(<=|>=|≤|≥|<|>)\s*(${NUM})`);
const RANGE_RE = new RegExp(String.raw`(${NUM})\s*(?:[-–—]|\s+a\s+)\s*(${NUM})`);
const UP_TO_RE = new RegExp(String.raw`\bhasta\s+(${NUM})`, "i");

/**
 * Read a printed reference such as "<65", "≤ 0,50", ">1.5", "0.6–6", "0,6 - 6", "0,6 a 6" or
 * "canine 0.6–6". Strict comparators ("<", ">") exclude the limit; ranges include both limits.
 */
export function parseReferenceText(text: string): ReferenceBounds | null {
  const comparator = COMPARATOR_RE.exec(text);
  if (comparator) {
    const value = parseDecimal(comparator[2]);
    if (value === null) return null;
    const op = comparator[1];
    const inclusive = op === "<=" || op === ">=" || op === "≤" || op === "≥";
    if (op.startsWith("<") || op === "≤") return { low: null, high: value, lowInclusive: true, highInclusive: inclusive };
    return { low: value, high: null, lowInclusive: inclusive, highInclusive: true };
  }

  const range = RANGE_RE.exec(text);
  if (range) {
    const low = parseDecimal(range[1]);
    const high = parseDecimal(range[2]);
    if (low === null || high === null || low > high) return null;
    return { low, high, lowInclusive: true, highInclusive: true };
  }

  const upTo = UP_TO_RE.exec(text);
  if (upTo) {
    const high = parseDecimal(upTo[1]);
    if (high !== null) return { low: null, high, lowInclusive: true, highInclusive: true };
  }
  return null;
}
