import { describe, expect, it } from "vitest";
import { DEFAULT_TIME_ZONE, resolveTimeZone } from "./time-zone";

describe("resolveTimeZone", () => {
  it("defaults to Buenos Aires when unset or blank", () => {
    expect(DEFAULT_TIME_ZONE).toBe("America/Argentina/Buenos_Aires");
    expect(resolveTimeZone(undefined)).toBe(DEFAULT_TIME_ZONE);
    expect(resolveTimeZone("")).toBe(DEFAULT_TIME_ZONE);
    expect(resolveTimeZone("   ")).toBe(DEFAULT_TIME_ZONE);
  });

  it("accepts valid IANA time zones and trims them", () => {
    expect(resolveTimeZone("Europe/Madrid")).toBe("Europe/Madrid");
    expect(resolveTimeZone(" America/Mexico_City ")).toBe("America/Mexico_City");
    expect(resolveTimeZone("UTC")).toBe("UTC");
  });

  it("falls back to the default for invalid time zones", () => {
    expect(resolveTimeZone("Mars/Olympus_Mons")).toBe(DEFAULT_TIME_ZONE);
    expect(resolveTimeZone("not a zone")).toBe(DEFAULT_TIME_ZONE);
  });
});
