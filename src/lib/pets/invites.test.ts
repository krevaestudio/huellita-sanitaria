import { describe, expect, it } from "vitest";
import { inviteErrorKey, inviteUrl, isInviteToken, requestOrigin } from "./invites";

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
});

describe("inviteUrl", () => {
  it("builds the invite page URL", () => {
    expect(inviteUrl("https://pets.example", token)).toBe(`https://pets.example/invite/${token}`);
  });
});
