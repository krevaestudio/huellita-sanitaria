import { isValidIsoDate } from "@/lib/medications/dates";
import { isSpecies, type Species } from "./species";

/** Text limits mirror the `pets` check constraints (0006_multi_pet.sql). */
export const MAX_NAME_LENGTH = 200;
export const MAX_BREED_LENGTH = 100;
export const MAX_NOTES_LENGTH = 2000;
/** `pets.weight_kg` is numeric(5, 2). */
export const MAX_WEIGHT_KG = 999.99;

export const SEXES = ["male", "female"] as const;
export type Sex = (typeof SEXES)[number];
export type SexLabels = Record<Sex, string>;

export function isSex(value: unknown): value is Sex {
  return typeof value === "string" && (SEXES as readonly string[]).includes(value);
}

export type PetInput = {
  name: string;
  species: Species;
  breed: string | null;
  /** A `Sex` code, or a legacy free-text value kept as it was. */
  sex: string | null;
  birth_date: string | null;
  weight_kg: number | null;
  notes: string | null;
};

export type PetFormError = "nameRequired" | "invalidSpecies" | "invalidSex" | "invalidDate" | "invalidWeight";

type Options = {
  /** Value already stored in `pets.sex` (entered before the form existed); allowed unchanged. */
  legacySex?: string | null;
};

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function parsePetForm(
  data: FormData,
  { legacySex }: Options = {},
): { ok: true; value: PetInput } | { ok: false; error: PetFormError } {
  const name = text(data, "name").slice(0, MAX_NAME_LENGTH);
  if (!name) return { ok: false, error: "nameRequired" };

  const species = text(data, "species");
  if (!isSpecies(species)) return { ok: false, error: "invalidSpecies" };

  const sex = text(data, "sex");
  if (sex && !isSex(sex) && sex !== legacySex) return { ok: false, error: "invalidSex" };

  const birthDate = text(data, "birth_date");
  if (birthDate && !isValidIsoDate(birthDate)) return { ok: false, error: "invalidDate" };

  const weightText = text(data, "weight_kg").replace(",", ".");
  let weight: number | null = null;
  if (weightText) {
    const parsed = /^\d+(\.\d+)?$/.test(weightText) ? Number(weightText) : Number.NaN;
    const rounded = Math.round(parsed * 100) / 100;
    if (!(rounded > 0 && rounded <= MAX_WEIGHT_KG)) return { ok: false, error: "invalidWeight" };
    weight = rounded;
  }

  return {
    ok: true,
    value: {
      name,
      species,
      breed: text(data, "breed").slice(0, MAX_BREED_LENGTH) || null,
      sex: sex || null,
      birth_date: birthDate || null,
      weight_kg: weight,
      notes: text(data, "notes").slice(0, MAX_NOTES_LENGTH) || null,
    },
  };
}
