import { describe, expect, it } from "vitest";
import { confirmFailurePath, confirmRedirectUrl, parseConfirmParams } from "./confirm";

describe("confirmRedirectUrl", () => {
  it("is the absolute URL of the safe next path on this site", () => {
    expect(confirmRedirectUrl("https://app.example", "/invitacion/abc")).toBe("https://app.example/invitacion/abc");
  });
  it("drops unsafe next values", () => {
    expect(confirmRedirectUrl("https://app.example", "//evil.example")).toBe("https://app.example/");
    expect(confirmRedirectUrl("https://app.example", null)).toBe("https://app.example/");
  });
});

describe("parseConfirmParams", () => {
  const params = (query: string) => new URLSearchParams(query);

  it("reads token_hash, type and a safe next path", () => {
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=%2Finvitacion%2Fx"))).toEqual({
      tokenHash: "abc",
      type: "email",
      next: "/invitacion/x",
    });
  });
  it("defaults next to / and rejects off-site targets", () => {
    expect(parseConfirmParams(params("token_hash=abc&type=signup"))?.next).toBe("/");
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=%2F%2Fevil.example"))?.next).toBe("/");
  });
  it("keeps only the path of an absolute next URL (the template sends {{ .RedirectTo }})", () => {
    expect(
      parseConfirmParams(params("token_hash=abc&type=email&next=https://app.example/invitacion/x"))?.next,
    ).toBe("/invitacion/x");
    // GoTrue falls back to SITE_URL when redirect_to is not allowed: land on the home page.
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=http://127.0.0.1:3000"))?.next).toBe("/");
    // Another host only ever yields a path on this site, never an off-site redirect.
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=https://evil.example/x"))?.next).toBe("/x");
    expect(parseConfirmParams(params("token_hash=abc&type=email&next=javascript:alert(1)"))?.next).toBe("/");
  });
  it("returns null without a token or with an unknown type", () => {
    expect(parseConfirmParams(params("type=email"))).toBeNull();
    expect(parseConfirmParams(params("token_hash=abc&type=sms"))).toBeNull();
    expect(parseConfirmParams(params("token_hash=abc"))).toBeNull();
  });
});

describe("confirmFailurePath", () => {
  it("sends a failed recovery link back to the reset request, with a notice", () => {
    expect(confirmFailurePath("recovery")).toBe("/recuperar-contrasena?link=expired");
  });

  it("sends other failed links to the login notice", () => {
    expect(confirmFailurePath("email")).toBe("/iniciar-sesion?confirm=failed");
    expect(confirmFailurePath(null)).toBe("/iniciar-sesion?confirm=failed");
  });
});
