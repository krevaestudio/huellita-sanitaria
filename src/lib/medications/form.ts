import { isValidIsoDate } from "./dates";
import { parseFrequencyChoice, parseQuantityChoice, type PresetError } from "./presets";

export const MAX_NAME_LENGTH = 200;

export type MedicationInfo = {
  name: string;
  purpose: string | null;
  active_ingredient: string | null;
  strength: string | null;
  prescriber: string | null;
  notes: string | null;
};

export type RegimenInput = {
  dose: string;
  frequency_hours: number | null;
  starts_on: string;
  ends_on: string | null;
  instructions: string | null;
};

export type MedicationFormError = PresetError | "nameRequired" | "startRequired" | "invalidDate" | "endBeforeStart";

type Parsed<T> = { ok: true; value: T } | { ok: false; error: MedicationFormError };

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function parseMedicationInfo(data: FormData): Parsed<MedicationInfo> {
  const name = text(data, "name").slice(0, MAX_NAME_LENGTH);
  if (!name) return { ok: false, error: "nameRequired" };
  return {
    ok: true,
    value: {
      name,
      purpose: text(data, "purpose") || null,
      active_ingredient: text(data, "active_ingredient") || null,
      strength: text(data, "strength") || null,
      prescriber: text(data, "prescriber") || null,
      notes: text(data, "notes") || null,
    },
  };
}

export function parseRegimen(data: FormData): Parsed<RegimenInput> {
  const dose = parseQuantityChoice(text(data, "dose_choice"), text(data, "dose_other"));
  if (!dose.ok) return dose;

  const frequency = parseFrequencyChoice(text(data, "frequency_choice"), text(data, "frequency_other"));
  if (!frequency.ok) return frequency;

  const startsOn = text(data, "starts_on");
  const endsOn = text(data, "ends_on");
  if (!startsOn) return { ok: false, error: "startRequired" };
  if (!isValidIsoDate(startsOn) || (endsOn && !isValidIsoDate(endsOn))) return { ok: false, error: "invalidDate" };
  if (endsOn && endsOn < startsOn) return { ok: false, error: "endBeforeStart" };

  return {
    ok: true,
    value: {
      dose: dose.value,
      frequency_hours: frequency.value,
      starts_on: startsOn,
      ends_on: endsOn || null,
      instructions: text(data, "instructions") || null,
    },
  };
}
