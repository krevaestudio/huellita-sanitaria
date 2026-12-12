import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/en";
import { es } from "@/lib/i18n/es";
import { isSpecies, SPECIES, speciesLabel } from "./species";

describe("isSpecies", () => {
  it("accepts every supported species", () => {
    expect(SPECIES).toEqual(["dog", "cat", "bird", "rabbit", "rodent", "ferret", "reptile", "other"]);
    for (const species of SPECIES) expect(isSpecies(species)).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isSpecies("Dog")).toBe(false);
    expect(isSpecies("horse")).toBe(false);
    expect(isSpecies("")).toBe(false);
    expect(isSpecies(null)).toBe(false);
    expect(isSpecies(undefined)).toBe(false);
  });
});

describe("speciesLabel", () => {
  it("uses the dictionary labels", () => {
    expect(speciesLabel("cat", es.pets.species)).toBe("Gato");
    expect(speciesLabel("cat", en.pets.species)).toBe("Cat");
  });

  it("has a label for every species in both languages", () => {
    for (const species of SPECIES) {
      expect(speciesLabel(species, es.pets.species)).not.toBe("");
      expect(speciesLabel(species, en.pets.species)).not.toBe("");
    }
  });

  it("falls back to the 'other' label for unknown values", () => {
    expect(speciesLabel("horse", en.pets.species)).toBe(en.pets.species.other);
  });
});
