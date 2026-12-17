// Quantity and frequency presets for a regimen, and the "1/4 cada 12 h" summary.

import { intlLocale } from "@/lib/i18n/intl";

export const OTHER = "other";
export const AS_NEEDED = "as_needed";

export const QUANTITY_PRESETS = ["1", "3/4", "1/2", "1/4"] as const;
/** Hours between doses, in the order shown in the select. */
export const FREQUENCY_PRESETS = [24, 12, 8, 48, 72, 168] as const;
export const WEEKLY_HOURS = 168;

export const MAX_QUANTITY_LENGTH = 50;
const MAX_FREQUENCY_HOURS = 999;

export type PresetError = "doseRequired" | "invalidDose" | "frequencyRequired" | "invalidFrequency";
type Parsed<T> = { ok: true; value: T } | { ok: false; error: PresetError };

/** The stored quantity text from the select value and the "Other" free text. */
export function parseQuantityChoice(choice: string, other: string): Parsed<string> {
  if (choice === OTHER) {
    const value = other.trim();
    if (!value) return { ok: false, error: "doseRequired" };
    if (value.length > MAX_QUANTITY_LENGTH) return { ok: false, error: "invalidDose" };
    return { ok: true, value };
  }
  if (!choice) return { ok: false, error: "doseRequired" };
  return (QUANTITY_PRESETS as readonly string[]).includes(choice)
    ? { ok: true, value: choice }
    : { ok: false, error: "invalidDose" };
}

function parseHours(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d+([.,]\d{1,2})?$/.test(value)) return null;
  const hours = Number(value.replace(",", "."));
  return hours > 0 && hours <= MAX_FREQUENCY_HOURS ? hours : null;
}

/** Hours between doses (null = as needed) from the select value and the "Other" hours. */
export function parseFrequencyChoice(choice: string, other: string): Parsed<number | null> {
  if (!choice) return { ok: false, error: "frequencyRequired" };
  if (choice === AS_NEEDED) return { ok: true, value: null };
  if (choice === OTHER) {
    const hours = parseHours(other);
    return hours === null ? { ok: false, error: "invalidFrequency" } : { ok: true, value: hours };
  }
  const hours = Number(choice);
  return (FREQUENCY_PRESETS as readonly number[]).includes(hours)
    ? { ok: true, value: hours }
    : { ok: false, error: "invalidFrequency" };
}

export type Choice = { choice: string; other: string };

/** Select + free-text defaults for a stored quantity (undefined = nothing chosen yet). */
export function quantityChoice(dose: string | undefined): Choice {
  if (dose === undefined) return { choice: "", other: "" };
  return (QUANTITY_PRESETS as readonly string[]).includes(dose) ? { choice: dose, other: "" } : { choice: OTHER, other: dose };
}

/** Select + free-text defaults for stored hours (null = as needed, undefined = nothing chosen yet). */
export function frequencyChoice(hours: number | null | undefined): Choice {
  if (hours === undefined) return { choice: "", other: "" };
  if (hours === null) return { choice: AS_NEEDED, other: "" };
  return (FREQUENCY_PRESETS as readonly number[]).includes(hours)
    ? { choice: String(hours), other: "" }
    : { choice: OTHER, other: String(hours) };
}

export type FrequencyLabels = { every: string; asNeeded: string; weekly: string };

const hoursFormatter = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 });

/** "cada 12 h" style label; `labels.every` contains a `{hours}` placeholder. */
export function frequencyLabel(hours: number | null, labels: FrequencyLabels): string {
  if (hours === null) return labels.asNeeded;
  if (hours === WEEKLY_HOURS) return labels.weekly;
  return labels.every.replace("{hours}", hoursFormatter.format(hours));
}

/** "1/4 cada 12 h" */
export function regimenSummary(
  regimen: { dose: string; frequency_hours: number | null },
  labels: FrequencyLabels,
): string {
  return `${regimen.dose} ${frequencyLabel(regimen.frequency_hours, labels)}`;
}
