import { describe, expect, it } from "vitest";
import { hasVerifiedFactor, mfaChallengePath, parseTotpCode } from "./mfa";

describe("parseTotpCode", () => {
  it("accepts six digits, ignoring spaces", () => {
    expect(parseTotpCode(" 123 456 ")).toBe("123456");
  });

  it.each(["12345", "1234567", "12a456", "", null])("rejects %o", (value) => {
    expect(parseTotpCode(value)).toBeNull();
  });
});

describe("hasVerifiedFactor", () => {
  it("is true when any factor is verified", () => {
    expect(hasVerifiedFactor({ factors: [{ status: "unverified" }, { status: "verified" }] })).toBe(true);
  });

  it("is false without factors or with only unverified ones", () => {
    expect(hasVerifiedFactor({ factors: [{ status: "unverified" }] })).toBe(false);
    expect(hasVerifiedFactor({})).toBe(false);
    expect(hasVerifiedFactor(null)).toBe(false);
  });
});

describe("mfaChallengePath", () => {
  it("keeps where the user was going as a same-origin path", () => {
    expect(mfaChallengePath("/documentos?kind=imaging")).toBe("/iniciar-sesion/verificacion?next=%2Fdocumentos%3Fkind%3Dimaging");
    expect(mfaChallengePath("//evil.example")).toBe("/iniciar-sesion/verificacion?next=%2F");
  });
});
