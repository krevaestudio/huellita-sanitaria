import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n/en";
import { es } from "@/lib/i18n/es";
import { animalAge, describeAnimal, parseListing, speciesShown } from "./public-animals";

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("parseListing", () => {
  it("shows the animal only when the box is checked", () => {
    expect(parseListing(form({ description: "  Juguetona. ", published: "on" }))).toEqual({
      ok: true,
      value: { description: "Juguetona.", published: true },
    });
    expect(parseListing(form({ description: " " }))).toEqual({ ok: true, value: { description: null, published: false } });
  });

  it("limits the text, counting a line break as one character", () => {
    const longest = `${"a".repeat(149)}\r\n${"b".repeat(150)}`;
    expect(parseListing(form({ description: longest }))).toMatchObject({ value: { description: longest.replace("\r\n", "\n") } });
    expect(parseListing(form({ description: "a".repeat(301) }))).toEqual({ ok: false, error: "listingTooLong" });
  });
});

describe("animalAge", () => {
  it.each([
    [0, "menos de un mes"],
    [1, "1 mes"],
    [11, "11 meses"],
    [12, "1 año"],
    [23, "1 año"],
    [24, "2 años"],
  ])("says %i months as %j", (months, text) => {
    expect(animalAge(months, es.shelterPage.animals)).toBe(text);
  });
});

describe("describeAnimal", () => {
  const kira = { species: "dog", breed: "Mestiza", sex: "female", age_months: 27, weight_kg: 18 };

  it("joins what the shelter loaded, in its language", () => {
    expect(describeAnimal(kira, es.shelterPage.animals, "es-AR")).toBe("Perra · Mestiza · 2 años · 18 kg");
    expect(describeAnimal(kira, en.shelterPage.animals, "en-US")).toBe("Female dog · Mestiza · 2 years · 18 kg");
    expect(describeAnimal({ ...kira, sex: "male", weight_kg: 3.85 }, es.shelterPage.animals, "es-AR")).toBe("Perro · Mestiza · 2 años · 3,85 kg");
    expect(describeAnimal({ ...kira, species: "bird", breed: null, weight_kg: 0.04 }, es.shelterPage.animals, "es-AR")).toBe("Ave hembra · 2 años · 0,04 kg");
  });

  it("leaves out what is missing", () => {
    const unknown = { species: "cat", breed: null, sex: null, age_months: null, weight_kg: null };
    expect(describeAnimal(unknown, es.shelterPage.animals, "es-AR")).toBe("Gato");
    expect(describeAnimal({ ...unknown, species: "unicorn", sex: "??" }, es.shelterPage.animals, "es-AR")).toBe("Otra especie");
  });
});

describe("speciesShown", () => {
  it("lists each species once, in the order of the forms", () => {
    expect(speciesShown([{ species: "cat" }, { species: "dog" }, { species: "cat" }])).toEqual(["dog", "cat"]);
    expect(speciesShown([])).toEqual([]);
  });
});
