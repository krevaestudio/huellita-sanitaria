import { describe, expect, it } from "vitest";
import { confirmRedirectUrl, parseConfirmParams } from "./confirm";

describe("confirmRedirectUrl", () => {
  it("points at /auth/confirm and carries a safe next path", () => {
    expect(confirmRedirectUrl("https://app.example", "/invite/abc")).toBe(
      "https://app.example/auth/confirm?next=%2Finvite%2Fabc",
    );
  });
  it("drops unsafe next values", () => {
    expect(confirmRedirectUrl("https://app.example", "//evil.example")).toBe("https://app.example/auth/confirm?next=%2F");
    expect(confirmRedirectUrl("https://app.example", null)).toBe("https://app.example/auth/confirm?next=%2F");
  });
});

describe("parseConfirmParams", () => {
  const params = (query: string) => new URLSearchParams(query);

  it("reads token_hash, type and a safe next path", () => {
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=%2Finvite%2Fx"))).toEqual({
      tokenHash: "abc",
      type: "email",
      next: "/invite/x",
    });
  });
  it("defaults next to / and rejects off-site targets", () => {
    expect(parseConfirmParams(params("token_hash=abc&type=signup"))?.next).toBe("/");
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=https://evil.example/x"))?.next).toBe("/");
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=%2F%2Fevil.example"))?.next).toBe("/");
  });
  it("returns null without a token or with an unknown type", () => {
    expect(parseConfirmParams(params("type=email"))).toBeNull();
    expect(parseConfirmParams(params("token_hash=abc&type=sms"))).toBeNull();
    expect(parseConfirmParams(params("token_hash=abc"))).toBeNull();
  });
});
