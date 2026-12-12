import { describe, expect, it } from "vitest";
import { isExistingAccountError, MIN_PASSWORD_LENGTH, parseSignup } from "./signup";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

const valid = { email: " ana@example.com ", password: "Correct horse 9", confirm_password: "Correct horse 9" };

describe("parseSignup", () => {
  it("trims the email and keeps the password as typed", () => {
    expect(parseSignup(form({ ...valid, password: " Spaced pw 1 ", confirm_password: " Spaced pw 1 " }))).toEqual({
      ok: true,
      value: { email: "ana@example.com", password: " Spaced pw 1 " },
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
  it("asks for at least 10 characters", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(10);
  });
  it("enforces the minimum password length", () => {
    const short = "Ab1" + "x".repeat(MIN_PASSWORD_LENGTH - 4);
    expect(parseSignup(form({ ...valid, password: short, confirm_password: short }))).toEqual({
      ok: false,
      error: "passwordTooShort",
    });
    const exact = "Ab1" + "x".repeat(MIN_PASSWORD_LENGTH - 3);
    expect(parseSignup(form({ ...valid, password: exact, confirm_password: exact })).ok).toBe(true);
  });
  it("requires lowercase, uppercase letters and a digit", () => {
    // Supabase Auth only counts ASCII letters and digits, so "Ñ" is not an uppercase letter for it.
    for (const weak of ["alllowercase1", "ALLUPPERCASE1", "NoDigitsHere", "1234567890", "Ñandú20245"]) {
      expect(parseSignup(form({ ...valid, password: weak, confirm_password: weak }))).toEqual({
        ok: false,
        error: "passwordTooWeak",
      });
    }
    expect(parseSignup(form({ ...valid, password: "Ñandú2024X", confirm_password: "Ñandú2024X" })).ok).toBe(true);
  });
  it("requires matching passwords", () => {
    expect(parseSignup(form({ ...valid, confirm_password: "Correct horse 9!" }))).toEqual({
      ok: false,
      error: "passwordMismatch",
    });
  });
});

describe("isExistingAccountError", () => {
  it("recognizes the Supabase codes for an email that is already registered", () => {
    expect(isExistingAccountError({ code: "user_already_exists" })).toBe(true);
    expect(isExistingAccountError({ code: "email_exists" })).toBe(true);
  });
  it("ignores other errors", () => {
    expect(isExistingAccountError({ code: "weak_password" })).toBe(false);
    expect(isExistingAccountError({ code: undefined })).toBe(false);
  });
});
