import { describe, expect, it } from "vitest";
import { MIN_PASSWORD_LENGTH, parseSignup } from "./signup";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

const valid = { email: " ana@example.com ", password: "correct horse", confirm_password: "correct horse" };

describe("parseSignup", () => {
  it("trims the email and keeps the password as typed", () => {
    expect(parseSignup(form({ ...valid, password: " spaced pw ", confirm_password: " spaced pw " }))).toEqual({
      ok: true,
      value: { email: "ana@example.com", password: " spaced pw " },
    });
  });
  it("requires every field", () => {
    expect(parseSignup(form({ ...valid, email: "  " }))).toEqual({ ok: false, error: "missingFields" });
    expect(parseSignup(form({ ...valid, password: "" }))).toEqual({ ok: false, error: "missingFields" });
    expect(parseSignup(form({ email: valid.email, password: valid.password }))).toEqual({ ok: false, error: "missingFields" });
  });
  it("rejects an email without @", () => {
    expect(parseSignup(form({ ...valid, email: "ana.example.com" }))).toEqual({ ok: false, error: "invalidEmail" });
  });
  it("enforces the minimum password length", () => {
    const short = "x".repeat(MIN_PASSWORD_LENGTH - 1);
    expect(parseSignup(form({ ...valid, password: short, confirm_password: short }))).toEqual({
      ok: false,
      error: "passwordTooShort",
    });
    const exact = "x".repeat(MIN_PASSWORD_LENGTH);
    expect(parseSignup(form({ ...valid, password: exact, confirm_password: exact })).ok).toBe(true);
  });
  it("requires matching passwords", () => {
    expect(parseSignup(form({ ...valid, confirm_password: "correct horse!" }))).toEqual({
      ok: false,
      error: "passwordMismatch",
    });
  });
});
