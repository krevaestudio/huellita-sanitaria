import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, resolveLocale } from "./locale";

describe("resolveLocale", () => {
  it("defaults to Spanish when unset", () => {
    expect(DEFAULT_LOCALE).toBe("es");
    expect(resolveLocale(undefined)).toBe("es");
    expect(resolveLocale("")).toBe("es");
  });

  it("accepts the supported locales", () => {
    expect(resolveLocale("es")).toBe("es");
    expect(resolveLocale("en")).toBe("en");
  });

  it("ignores case and surrounding whitespace", () => {
    expect(resolveLocale(" EN ")).toBe("en");
  });

  it("falls back to Spanish for unknown values", () => {
    expect(resolveLocale("fr")).toBe("es");
    expect(resolveLocale("en-US")).toBe("es");
  });
});
