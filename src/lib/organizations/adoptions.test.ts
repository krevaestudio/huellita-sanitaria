import { describe, expect, it } from "vitest";
import { adoptedAnimals, adoptionPath } from "./adoptions";

const token = "0123456789abcdef".repeat(4);

describe("adoptionPath", () => {
  it("carries the token", () => {
    expect(adoptionPath(token)).toBe(`/adopcion/${token}`);
  });
});

describe("adoptedAnimals", () => {
  const luna = { id: "1", name: "Luna", species: "cat", breed: null, microchip: "985112000123456" };

  it("lists them as adopted, with the dates kept in the adoption", () => {
    expect(adoptedAnimals([{ adopted_at: "2026-12-17T15:00:00Z", intake_date: "2026-03-12", pets: luna }])).toEqual([
      { ...luna, shelter_status: "adopted", intake_date: "2026-03-12", adopted_on: "2026-12-17" },
    ]);
  });

  it("uses the local day of the adoption", () => {
    expect(adoptedAnimals([{ adopted_at: "2026-12-18T01:30:00Z", intake_date: null, pets: luna }])[0].adopted_on).toBe("2026-12-17");
  });

  it("leaves out an animal that can no longer be read", () => {
    expect(adoptedAnimals([{ adopted_at: "2026-12-17T15:00:00Z", intake_date: null, pets: null }])).toEqual([]);
  });
});
