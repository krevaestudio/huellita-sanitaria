// Allowed values of `pets.species`; keep in sync with the check constraint in 0005_species.sql.
export const SPECIES = ["dog", "cat", "bird", "rabbit", "rodent", "ferret", "reptile", "other"] as const;
export type Species = (typeof SPECIES)[number];

export type SpeciesLabels = Record<Species, string>;

export function isSpecies(value: unknown): value is Species {
  return typeof value === "string" && (SPECIES as readonly string[]).includes(value);
}

/** Display label for a stored species; unknown values read as "other". */
export function speciesLabel(species: string, labels: SpeciesLabels): string {
  return labels[isSpecies(species) ? species : "other"];
}
