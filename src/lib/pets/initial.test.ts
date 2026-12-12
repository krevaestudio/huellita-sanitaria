import { describe, expect, it } from "vitest";
import { petInitial } from "./initial";

describe("petInitial", () => {
  it("returns the first letter in upper case", () => {
    expect(petInitial("duque")).toBe("D");
  });

  it("ignores leading whitespace", () => {
    expect(petInitial("  luna")).toBe("L");
  });

  it("keeps accented and non-Latin letters whole", () => {
    expect(petInitial("ñandú")).toBe("Ñ");
    expect(petInitial("Élan")).toBe("É");
  });

  it("keeps a leading emoji as one character", () => {
    expect(petInitial("🐶 Toby")).toBe("🐶");
  });

  it("falls back to a placeholder for a blank name", () => {
    expect(petInitial("")).toBe("?");
    expect(petInitial("   ")).toBe("?");
  });
});
