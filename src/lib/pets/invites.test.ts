import { describe, expect, it } from "vitest";
import { inviteErrorKey, inviteOrigin, inviteUrl, isInviteToken, requestOrigin, resolveSiteUrl } from "./invites";

const token = "a".repeat(32) + "0123456789abcdef0123456789abcdef";

describe("isInviteToken", () => {
  it("accepts 64 lowercase hex characters only", () => {
    expect(isInviteToken(token)).toBe(true);
    expect(isInviteToken(token.toUpperCase())).toBe(false);
    expect(isInviteToken(token.slice(1))).toBe(false);
    expect(isInviteToken(`${token}0`)).toBe(false);
    expect(isInviteToken("../../etc")).toBe(false);
  });
});

describe("inviteErrorKey", () => {
  it("maps the RPC error codes", () => {
    expect(inviteErrorKey("invite_not_found")).toBe("notFound");
    expect(inviteErrorKey("invite_used")).toBe("used");
    expect(inviteErrorKey("invite_expired")).toBe("expired");
    expect(inviteErrorKey("invite_revoked")).toBe("revoked");
  });
  it("treats anything else as a generic failure", () => {
    expect(inviteErrorKey("not_authenticated")).toBe("failed");
    expect(inviteErrorKey(undefined)).toBe("failed");
  });
});

describe("requestOrigin", () => {
  const headers = (entries: Record<string, string>) => new Headers(entries);
  it("uses the forwarded protocol and host", () => {
    expect(requestOrigin(headers({ host: "internal:3000", "x-forwarded-host": "pets.example", "x-forwarded-proto": "https" }))).toBe(
      "https://pets.example",
    );
  });
  it("defaults to https, or http for localhost", () => {
    expect(requestOrigin(headers({ host: "pets.example" }))).toBe("https://pets.example");
    expect(requestOrigin(headers({ host: "localhost:3000" }))).toBe("http://localhost:3000");
    expect(requestOrigin(headers({ host: "127.0.0.1:3000" }))).toBe("http://127.0.0.1:3000");
  });
  it("uses the first value of comma-separated forwarded headers", () => {
    expect(requestOrigin(headers({ "x-forwarded-host": "a.example, b.example", "x-forwarded-proto": "https,http" }))).toBe(
      "https://a.example",
    );
  });
  it("returns null without a host", () => {
    expect(requestOrigin(headers({}))).toBeNull();
  });
  it("ignores forwarded protocols other than http and https", () => {
    expect(requestOrigin(headers({ host: "pets.example", "x-forwarded-proto": "javascript" }))).toBe("https://pets.example");
    expect(requestOrigin(headers({ host: "localhost:3000", "x-forwarded-proto": "ftp" }))).toBe("http://localhost:3000");
    expect(requestOrigin(headers({ host: "pets.example", "x-forwarded-proto": "HTTP" }))).toBe("http://pets.example");
  });
});

describe("resolveSiteUrl", () => {
  it("returns null when unset or blank", () => {
    expect(resolveSiteUrl(undefined)).toBeNull();
    expect(resolveSiteUrl("")).toBeNull();
    expect(resolveSiteUrl("  ")).toBeNull();
  });
  it("returns the origin of a valid http(s) URL, without a trailing slash", () => {
    expect(resolveSiteUrl("https://pets.example")).toBe("https://pets.example");
    expect(resolveSiteUrl(" https://pets.example/ ")).toBe("https://pets.example");
    expect(resolveSiteUrl("http://localhost:3100")).toBe("http://localhost:3100");
    expect(resolveSiteUrl("HTTPS://Pets.Example")).toBe("https://pets.example");
  });
  it("rejects other protocols, non-URLs and URLs that are not a bare origin", () => {
    expect(resolveSiteUrl("javascript:alert(1)")).toBeNull();
    expect(resolveSiteUrl("ftp://pets.example")).toBeNull();
    expect(resolveSiteUrl("pets.example")).toBeNull();
    expect(resolveSiteUrl("https://pets.example/app")).toBeNull();
    expect(resolveSiteUrl("https://pets.example/?x=1")).toBeNull();
    expect(resolveSiteUrl("https://user:pass@pets.example")).toBeNull();
  });
});

describe("inviteOrigin", () => {
  const headers = new Headers({ host: "evil.example", "x-forwarded-host": "evil.example" });
  it("prefers the configured site URL over request headers", () => {
    expect(inviteOrigin("https://pets.example/", headers)).toBe("https://pets.example");
  });
  it("falls back to the request origin when the site URL is unset or invalid", () => {
    expect(inviteOrigin(undefined, headers)).toBe("https://evil.example");
    expect(inviteOrigin("not a url", headers)).toBe("https://evil.example");
    expect(inviteOrigin(undefined, new Headers())).toBeNull();
  });
});

describe("inviteUrl", () => {
  it("builds the invite page URL", () => {
    expect(inviteUrl("https://pets.example", token)).toBe(`https://pets.example/invitacion/${token}`);
  });
});
