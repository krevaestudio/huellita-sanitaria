import { fill } from "@/lib/medications/text";
import { SPECIES, isSpecies, type Species } from "@/lib/pets/species";

/** Animals on an organization's public page. Limits mirror 0026_public_animals.sql. */
export const PHOTO_BUCKET = "animal-photos";
export const MAX_PHOTO_BYTES = 524288;
/** Longest side of a saved photo, in pixels: sharp on a phone and around 150 KB. */
export const MAX_PHOTO_SIDE = 1000;
export const MAX_LISTING_LENGTH = 300;
/** How many animals get_organization_animals returns. */
export const MAX_PUBLIC_ANIMALS = 200;

/** What get_organization_animals tells about each animal. */
export type PublicAnimal = {
  name: string;
  species: string;
  breed: string | null;
  sex: string | null;
  age_months: number | null;
  weight_kg: number | null;
  shelter_status: string;
  description: string | null;
  photo_path: string | null;
};

export type AnimalLabels = {
  species: Record<Species, { any: string; male: string; female: string }>;
  age: { newborn: string; month: string; months: string; year: string; years: string };
  weight: string;
};

/** Reads the public page form of an animal. Blank text clears it. */
export function parseListing(
  data: FormData,
): { ok: true; value: { description: string | null; published: boolean } } | { ok: false; error: "listingTooLong" } {
  const text = data.get("description");
  // Forms send line breaks as CRLF; the length limit counts them as one character.
  const description = (typeof text === "string" ? text.replace(/\r\n?/g, "\n").trim() : "") || null;
  if (description && description.length > MAX_LISTING_LENGTH) return { ok: false, error: "listingTooLong" };
  return { ok: true, value: { description, published: data.get("published") === "on" } };
}

export function animalAge(months: number, { age }: Pick<AnimalLabels, "age">): string {
  if (months < 1) return age.newborn;
  if (months < 12) return months === 1 ? age.month : fill(age.months, { count: String(months) });
  const years = Math.floor(months / 12);
  return years === 1 ? age.year : fill(age.years, { count: String(years) });
}

/** One line such as "Perra · Mestiza · 2 años · 18 kg", with only what the shelter loaded. */
export function describeAnimal(
  { species, breed, sex, age_months, weight_kg }: Pick<PublicAnimal, "species" | "breed" | "sex" | "age_months" | "weight_kg">,
  labels: AnimalLabels,
  intlLocale: string,
): string {
  const kind = labels.species[isSpecies(species) ? species : "other"];
  return [
    sex === "male" || sex === "female" ? kind[sex] : kind.any,
    breed,
    age_months !== null && animalAge(age_months, labels),
    weight_kg !== null &&
      fill(labels.weight, { weight: new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 }).format(weight_kg) }),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Species among these animals, for the filter. */
export function speciesShown(animals: readonly { species: string }[]): Species[] {
  return SPECIES.filter((species) => animals.some((animal) => animal.species === species));
}
