import { describe, expect, it } from "vitest";
import { LANDING_PATH, isLandingEnabled, shouldShowLanding } from "./index";

describe("isLandingEnabled", () => {
  it("is on only for the exact value `true`", () => {
    expect(isLandingEnabled("true")).toBe(true);
  });

  it.each([undefined, "", "false", "1", "TRUE", "True", " true", "yes"])("is off for %j", (value) => {
    expect(isLandingEnabled(value)).toBe(false);
  });
});

describe("shouldShowLanding", () => {
  it("shows the landing to a visitor without a session at `/` when the flag is on", () => {
    expect(shouldShowLanding({ flag: "true", isAuthenticated: false, pathname: "/" })).toBe(true);
  });

  it("does not show it when the flag is not exactly `true`", () => {
    for (const flag of [undefined, "false", "1", "TRUE", ""]) {
      expect(shouldShowLanding({ flag, isAuthenticated: false, pathname: "/" })).toBe(false);
    }
  });

  it("does not show it to a signed-in user", () => {
    expect(shouldShowLanding({ flag: "true", isAuthenticated: true, pathname: "/" })).toBe(false);
  });

  it("only matches `/` exactly", () => {
    for (const pathname of ["/mascotas", "/inicio", "/acerca-de", "//", "/x/"]) {
      expect(shouldShowLanding({ flag: "true", isAuthenticated: false, pathname })).toBe(false);
    }
  });

  it("exposes the internal route", () => {
    expect(LANDING_PATH).toBe("/inicio");
  });
});
