import { describe, expect, it } from "vitest";
import { parseNewPassword, parsePasswordChange } from "./password";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("parseNewPassword", () => {
  it("accepts a strong password typed twice, keeping spaces", () => {
    expect(parseNewPassword(form({ password: " Abcdefgh12 ", confirm_password: " Abcdefgh12 " }))).toEqual({
      ok: true,
      value: " Abcdefgh12 ",
    });
  });

  it.each([
    [{ password: "", confirm_password: "" }, "missingFields"],
    [{ password: "Abc12", confirm_password: "Abc12" }, "passwordTooShort"],
    [{ password: "abcdefgh12", confirm_password: "abcdefgh12" }, "passwordTooWeak"],
    [{ password: "Abcdefgh12", confirm_password: "Abcdefgh13" }, "passwordMismatch"],
  ])("rejects %o with %s", (fields, error) => {
    expect(parseNewPassword(form(fields))).toEqual({ ok: false, error });
  });
});

describe("parsePasswordChange", () => {
  const valid = { current_password: "Old-pass-123", password: "Newpass1234", confirm_password: "Newpass1234" };

  it("returns the current and new password, and no code when none was typed", () => {
    expect(parsePasswordChange(form(valid))).toEqual({
      ok: true,
      value: { current: "Old-pass-123", password: "Newpass1234", nonce: null },
    });
  });

  it("keeps the email code without spaces", () => {
    const result = parsePasswordChange(form({ ...valid, nonce: " 123 456 " }));
    expect(result.ok && result.value.nonce).toBe("123456");
  });

  it("requires the current password", () => {
    expect(parsePasswordChange(form({ ...valid, current_password: "" }))).toEqual({ ok: false, error: "currentRequired" });
  });

  it("checks the new password like signup does", () => {
    expect(parsePasswordChange(form({ ...valid, confirm_password: "Other12345" }))).toEqual({
      ok: false,
      error: "passwordMismatch",
    });
  });
});
