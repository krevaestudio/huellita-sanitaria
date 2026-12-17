import { describe, expect, it } from "vitest";
import { animalListPath, listAnimals, parseAnimalFields, parseAnimalFilter, parseMicrochip, type ListedAnimal } from "./animals";

const ORG = "11111111-1111-4111-8111-111111111111";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

describe("parseAnimalFields", () => {
  it("reads the status, intake date and microchip", () => {
    expect(parseAnimalFields(form({ shelter_status: "foster", intake_date: "2026-03-12", microchip: "985 112-000.123456" }))).toEqual({
      ok: true,
      value: { shelter_status: "foster", intake_date: "2026-03-12", microchip: "985112000123456" },
    });
  });

  it("keeps the date and microchip optional, and stores letters in capitals", () => {
    expect(parseAnimalFields(form({ shelter_status: "available", intake_date: "", microchip: " " }))).toEqual({
      ok: true,
      value: { shelter_status: "available", intake_date: null, microchip: null },
    });
    expect(parseAnimalFields(form({ shelter_status: "adopted", microchip: "0a1b2c3d4e" }))).toMatchObject({
      value: { microchip: "0A1B2C3D4E" },
    });
  });

  it("rejects unknown statuses, impossible dates and malformed microchips", () => {
    expect(parseAnimalFields(form({ shelter_status: "sold" }))).toEqual({ ok: false, error: "invalidShelterStatus" });
    expect(parseAnimalFields(form({}))).toEqual({ ok: false, error: "invalidShelterStatus" });
    expect(parseAnimalFields(form({ shelter_status: "available", intake_date: "2026-02-30" }))).toEqual({
      ok: false,
      error: "invalidIntakeDate",
    });
    for (const microchip of ["12345678", "1234567890123456", "98511200012345ñ"]) {
      expect(parseAnimalFields(form({ shelter_status: "available", microchip }))).toEqual({ ok: false, error: "invalidMicrochip" });
    }
  });
});

describe("parseMicrochip", () => {
  it("reads only the microchip, for an adopted pet", () => {
    expect(parseMicrochip(form({ microchip: "985-112", shelter_status: "foster" }))).toEqual({ ok: false, error: "invalidMicrochip" });
    expect(parseMicrochip(form({ microchip: "985 112 000 123 456", shelter_status: "foster" }))).toEqual({
      ok: true,
      value: { microchip: "985112000123456" },
    });
    expect(parseMicrochip(form({ microchip: "" }))).toEqual({ ok: true, value: { microchip: null } });
  });
});

describe("the list's address", () => {
  it("reads the search, status and page", () => {
    expect(parseAnimalFilter({ buscar: "  luna ", estado: "en-transito", pagina: "3" })).toEqual({
      query: "luna",
      status: "foster",
      page: 3,
    });
  });

  it("ignores missing, unknown and repeated values", () => {
    const everything = { query: "", status: null, page: 1 };
    expect(parseAnimalFilter({})).toEqual(everything);
    expect(parseAnimalFilter({ estado: "vendido", pagina: "-2" })).toEqual(everything);
    expect(parseAnimalFilter({ buscar: ["a", "b"], estado: ["adoptado"], pagina: "1e3" })).toEqual(everything);
  });

  it("writes only what differs from the full list, and reads back the same", () => {
    expect(animalListPath(ORG)).toBe(`/organizaciones/${ORG}/animales`);
    expect(animalListPath(ORG, { query: "", status: null, page: 1 })).toBe(`/organizaciones/${ORG}/animales`);
    for (const status of ["available", "foster", "adopted"] as const) {
      const filter = { query: "ñ & luna", status, page: 2 };
      const url = new URL(animalListPath(ORG, filter), "http://x");
      expect(parseAnimalFilter(Object.fromEntries(url.searchParams))).toEqual(filter);
    }
  });
});

describe("listAnimals", () => {
  const animal = (name: string, shelter_status: string, microchip: string | null = null): ListedAnimal => ({
    name,
    shelter_status,
    microchip,
  });
  const animals = [
    animal("Lucía", "available", "985112000123456"),
    animal("Ñandú", "foster"),
    animal("Luna", "adopted", "0A1B2C3D4E"),
    animal("Lucio", "available"),
  ];
  const names = (filter: Parameters<typeof listAnimals>[1]) => listAnimals(animals, filter).rows.map((row) => row.name);

  it("finds names without minding accents or capitals", () => {
    expect(names({ query: "lucia", status: null, page: 1 })).toEqual(["Lucía"]);
    expect(names({ query: "NANDU", status: null, page: 1 })).toEqual(["Ñandú"]);
    expect(names({ query: "luc", status: null, page: 1 })).toEqual(["Lucía", "Lucio"]);
  });

  it("finds part of a microchip, however it is written", () => {
    expect(names({ query: "985 112-000", status: null, page: 1 })).toEqual(["Lucía"]);
    expect(names({ query: "2c3d", status: null, page: 1 })).toEqual(["Luna"]);
    expect(names({ query: "-", status: null, page: 1 })).toEqual([]);
  });

  it("filters by status and counts every status within the search", () => {
    const result = listAnimals(animals, { query: "lu", status: "available", page: 1 });
    expect(result.rows.map((row) => row.name)).toEqual(["Lucía", "Lucio"]);
    expect(result.counts).toEqual({ all: 3, available: 2, foster: 0, adopted: 1 });
  });

  it("splits long lists into pages, keeping the order and staying within them", () => {
    const many = Array.from({ length: 120 }, (_, i) => animal(`A${i}`, "available"));
    const page = (number: number) => listAnimals(many, { query: "", status: null, page: number });
    expect(page(1).rows).toEqual(many.slice(0, 50));
    expect(page(3).rows).toEqual(many.slice(100));
    expect(page(3)).toMatchObject({ page: 3, pages: 3 });
    expect(page(99)).toMatchObject({ page: 3, rows: many.slice(100) });
    expect(listAnimals([], { query: "", status: null, page: 1 })).toMatchObject({ rows: [], page: 1, pages: 1 });
  });
});
