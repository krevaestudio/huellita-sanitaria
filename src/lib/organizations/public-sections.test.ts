import { describe, expect, it } from "vitest";
import { shelterSections } from "./public-sections";

describe("shelterSections", () => {
  it("lists every section the page shows, in page order", () => {
    expect(shelterSections({ animals: true, donation: true, contact: true })).toEqual(["animales", "donar", "contacto"]);
  });

  it("lists no section when the page only has the shelter's name", () => {
    expect(shelterSections({ animals: false, donation: false, contact: false })).toEqual([]);
  });

  it("leaves out the sections the page does not show", () => {
    expect(shelterSections({ animals: true, donation: false, contact: true })).toEqual(["animales", "contacto"]);
    expect(shelterSections({ animals: false, donation: true, contact: false })).toEqual(["donar"]);
  });
});
