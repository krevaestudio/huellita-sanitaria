import { describe, expect, it } from "vitest";
import { fill } from "./text";

describe("fill", () => {
  it("replaces every known placeholder and leaves unknown ones", () => {
    expect(fill("Dada por {name} a las {time}", { name: "Ana", time: "08:00" })).toBe("Dada por Ana a las 08:00");
    expect(fill("{a} {b}", { a: 1 })).toBe("1 {b}");
  });
});
