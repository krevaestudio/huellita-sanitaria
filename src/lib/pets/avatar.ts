import { isSpecies, type Species } from "./species";

/** Icon shown in a pet's round avatar; "paw" covers species without a dedicated icon. */
export type SpeciesIconName = "dog" | "cat" | "bird" | "rabbit" | "rat" | "turtle" | "paw";

const ICONS: Record<Species, SpeciesIconName> = {
  dog: "dog",
  cat: "cat",
  bird: "bird",
  rabbit: "rabbit",
  rodent: "rat",
  reptile: "turtle",
  ferret: "paw",
  other: "paw",
};

/** Avatar icon for a stored species; unknown or missing values get the paw. */
export function speciesIconName(species: string | null | undefined): SpeciesIconName {
  return isSpecies(species) ? ICONS[species] : "paw";
}
