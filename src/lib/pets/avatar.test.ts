import { describe, expect, it } from "vitest";
import { speciesIconName } from "./avatar";

describe("speciesIconName", () => {
  it.each([
    ["dog", "dog"],
    ["cat", "cat"],
    ["bird", "bird"],
    ["rabbit", "rabbit"],
    ["rodent", "rat"],
    ["reptile", "turtle"],
    ["ferret", "paw"],
    ["other", "paw"],
  ] as const)("maps %s to the %s icon", (species, icon) => {
    expect(speciesIconName(species)).toBe(icon);
  });

  it("falls back to the paw for unknown or missing species", () => {
    expect(speciesIconName("dragon")).toBe("paw");
    expect(speciesIconName("")).toBe("paw");
    expect(speciesIconName(null)).toBe("paw");
  });
});
