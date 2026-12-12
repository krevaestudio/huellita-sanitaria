import type { Enums } from "@/lib/supabase/database.types";
import { parseReferenceText, type ReferenceBounds } from "./reference";

export type ResultFlag = Enums<"result_flag">;

export const RESULT_FLAGS = ["low", "normal", "high", "abnormal"] as const satisfies readonly ResultFlag[];

/** Flags a person may set by hand on a qualitative value. */
export const MANUAL_FLAGS = ["normal", "abnormal"] as const satisfies readonly ResultFlag[];
export type ManualFlag = (typeof MANUAL_FLAGS)[number];

export function isManualFlag(value: unknown): value is ManualFlag {
  return typeof value === "string" && (MANUAL_FLAGS as readonly string[]).includes(value);
}

export type FlagInput = {
  value_numeric: number | null;
  value_text: string | null;
  ref_low: number | null;
  ref_high: number | null;
  ref_text: string | null;
};

function bounds(input: FlagInput): ReferenceBounds | null {
  if (input.ref_low !== null || input.ref_high !== null) {
    return { low: input.ref_low, high: input.ref_high, lowInclusive: true, highInclusive: true };
  }
  return input.ref_text ? parseReferenceText(input.ref_text) : null;
}

/**
 * Numeric values are compared with `ref_low`/`ref_high` (inclusive) or, when both are empty,
 * with a parseable `ref_text`. Qualitative values only carry a manual normal/abnormal choice.
 */
export function computeFlag(input: FlagInput, manual?: string | null): ResultFlag | null {
  if (input.value_numeric === null) return isManualFlag(manual) ? manual : null;

  const range = bounds(input);
  if (!range) return null;
  const value = input.value_numeric;
  if (range.low !== null && (range.lowInclusive ? value < range.low : value <= range.low)) return "low";
  if (range.high !== null && (range.highInclusive ? value > range.high : value >= range.high)) return "high";
  return "normal";
}

export function isOutOfRange(flag: ResultFlag | null): boolean {
  return flag === "low" || flag === "high" || flag === "abnormal";
}
