import { describe, expect, it } from "vitest";
import { MAX_BREED_LENGTH, MAX_NAME_LENGTH, MAX_NOTES_LENGTH, MAX_WEIGHT_KG, parsePetForm } from "./form";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

const minimal = { name: "Luna", species: "cat" };

describe("parsePetForm", () => {
  it("trims fields and turns blanks into null", () => {
    expect(
      parsePetForm(
        form({ name: " Luna ", species: "cat", breed: " Siamese ", sex: "female", birth_date: "2020-03-01", weight_kg: " 4,5 ", notes: " " }),
      ),
    ).toEqual({
      ok: true,
      value: { name: "Luna", species: "cat", breed: "Siamese", sex: "female", birth_date: "2020-03-01", weight_kg: 4.5, notes: null },
    });
  });
  it("accepts only the name and species", () => {
    expect(parsePetForm(form(minimal))).toEqual({
      ok: true,
      value: { name: "Luna", species: "cat", breed: null, sex: null, birth_date: null, weight_kg: null, notes: null },
    });
  });
  it("requires a name", () => {
    expect(parsePetForm(form({ ...minimal, name: "   " }))).toEqual({ ok: false, error: "nameRequired" });
  });
  it("requires a supported species", () => {
    expect(parsePetForm(form({ name: "Luna" }))).toEqual({ ok: false, error: "invalidSpecies" });
    expect(parsePetForm(form({ ...minimal, species: "dragon" }))).toEqual({ ok: false, error: "invalidSpecies" });
  });
  it("accepts known sexes and keeps a legacy stored value only when allowed", () => {
    expect(parsePetForm(form({ ...minimal, sex: "unicorn" }))).toEqual({ ok: false, error: "invalidSex" });
    expect(parsePetForm(form({ ...minimal, sex: "macho" }), { legacySex: "macho" })).toMatchObject({
      ok: true,
      value: { sex: "macho" },
    });
  });
  it("validates the birth date format", () => {
    expect(parsePetForm(form({ ...minimal, birth_date: "01/03/2020" }))).toEqual({ ok: false, error: "invalidDate" });
    expect(parsePetForm(form({ ...minimal, birth_date: "2020-02-30" }))).toEqual({ ok: false, error: "invalidDate" });
  });
  it("requires a positive weight within range", () => {
    for (const weight_kg of ["0", "-2", "abc", String(MAX_WEIGHT_KG + 1)]) {
      expect(parsePetForm(form({ ...minimal, weight_kg }))).toEqual({ ok: false, error: "invalidWeight" });
    }
    expect(parsePetForm(form({ ...minimal, weight_kg: "12.345" }))).toMatchObject({ ok: true, value: { weight_kg: 12.35 } });
  });
  it("caps text fields at the database limits", () => {
    const result = parsePetForm(
      form({ ...minimal, name: "n".repeat(MAX_NAME_LENGTH + 5), breed: "b".repeat(MAX_BREED_LENGTH + 5), notes: "x".repeat(MAX_NOTES_LENGTH + 5) }),
    );
    expect(result).toMatchObject({
      ok: true,
      value: { name: "n".repeat(MAX_NAME_LENGTH), breed: "b".repeat(MAX_BREED_LENGTH), notes: "x".repeat(MAX_NOTES_LENGTH) },
    });
    expect([MAX_NAME_LENGTH, MAX_BREED_LENGTH, MAX_NOTES_LENGTH]).toEqual([200, 100, 2000]);
  });
});
