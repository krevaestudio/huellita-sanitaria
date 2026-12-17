// Regression probes from the independent verification of account security (recovery, TOTP).
import { describe, expect, it } from "vitest";
import { confirmFailurePath, parseConfirmParams } from "./confirm";
import { hasVerifiedFactor, mfaChallengePath, parseTotpCode } from "./mfa";

const evil = [
  "//evil.com",
  "/\\evil.com",
  "https://evil.com",
  "/%2F%2Fevil.com",
  "/..//evil.com",
  "/\t/evil.com",
  "javascript:alert(1)",
  "/iniciar-sesion/verificacion?next=//evil.com",
];

describe("account security probes", () => {
  it("mfaChallengePath never leaves the site", () => {
    for (const value of evil) {
      const path = mfaChallengePath(value);
      expect(path.startsWith("/iniciar-sesion/verificacion?next=")).toBe(true);
      const inner = decodeURIComponent(path.slice("/iniciar-sesion/verificacion?next=".length));
      expect(new URL(inner, "http://x.test").origin).toBe("http://x.test");
      expect(inner.startsWith("//")).toBe(false);
    }
  });

  it("keeps the next path of an email link same-origin for absolute URLs", () => {
    for (const value of ["https://evil.com//evil.com", "https://evil.com/\\evil.com", "http://a@evil.com/x", "https:////evil.com"]) {
      const parsed = parseConfirmParams(new URLSearchParams({ token_hash: "x", type: "recovery", next: value }));
      expect(parsed && new URL(parsed.next, "http://x.test").origin).toBe("http://x.test");
    }
  });

  it("accepts only six ASCII digits as a TOTP code", () => {
    expect(parseTotpCode("123 456")).toBe("123456");
    for (const value of ["12345", "1234567", "12345a", "", null, undefined, ["123456"], "１２３４５６"]) {
      expect(parseTotpCode(value)).toBeNull();
    }
  });

  it("counts only verified factors", () => {
    expect(hasVerifiedFactor({ factors: [{ status: "unverified" }] })).toBe(false);
    expect(hasVerifiedFactor({ factors: [{ status: "verified" }] })).toBe(true);
    expect(hasVerifiedFactor(null)).toBe(false);
  });

  it("sends a failed recovery link to the reset request page", () => {
    expect(confirmFailurePath("recovery")).toBe("/recuperar-contrasena?link=expired");
    expect(confirmFailurePath("signup")).toBe("/iniciar-sesion?confirm=failed");
  });
});
