import { describe, expect, it } from "vitest";
import { inviteTokenFromNext, isSignupRequiresInvite, parseSignupMode } from "./invite-token";

const token = "0123456789abcdef".repeat(4);

describe("inviteTokenFromNext", () => {
  it("extracts the token from an invite path", () => {
    expect(inviteTokenFromNext(`/invitacion/${token}`)).toBe(token);
  });
  it("ignores a query string or fragment after the token", () => {
    expect(inviteTokenFromNext(`/invitacion/${token}?from=mail`)).toBe(token);
    expect(inviteTokenFromNext(`/invitacion/${token}#top`)).toBe(token);
  });
  it("also reads an adoption link", () => {
    expect(inviteTokenFromNext(`/adopcion/${token}`)).toBe(token);
    expect(inviteTokenFromNext(`/adopcion/${token}/extra`)).toBeNull();
    expect(inviteTokenFromNext(`/invitacion-organizacion/${token}`)).toBeNull();
  });
  it("returns null for anything that is not an invite path", () => {
    expect(inviteTokenFromNext(undefined)).toBeNull();
    expect(inviteTokenFromNext(null)).toBeNull();
    expect(inviteTokenFromNext("")).toBeNull();
    expect(inviteTokenFromNext("/")).toBeNull();
    expect(inviteTokenFromNext("/mascotas")).toBeNull();
    expect(inviteTokenFromNext(`/invitacion/${token}/extra`)).toBeNull();
    expect(inviteTokenFromNext(`/invitacion/${token.toUpperCase()}`)).toBeNull();
    expect(inviteTokenFromNext(`/invitacion/${token.slice(1)}`)).toBeNull();
    expect(inviteTokenFromNext(`https://evil.example/invitacion/${token}`)).toBeNull();
    expect(inviteTokenFromNext(`//evil.example/invitacion/${token}`)).toBeNull();
    expect(inviteTokenFromNext(42)).toBeNull();
  });
});

describe("isSignupRequiresInvite", () => {
  it("recognizes the auth hook rejection", () => {
    expect(isSignupRequiresInvite({ message: "signup_requires_invite" })).toBe(true);
  });
  it("ignores other errors", () => {
    expect(isSignupRequiresInvite({ message: "User already registered" })).toBe(false);
    expect(isSignupRequiresInvite({})).toBe(false);
  });
});

describe("parseSignupMode", () => {
  it("accepts the known modes", () => {
    expect(parseSignupMode("open")).toBe("open");
    expect(parseSignupMode("invite_only")).toBe("invite_only");
  });
  it("treats anything else as open (the auth hook still enforces the real mode)", () => {
    expect(parseSignupMode(null)).toBe("open");
    expect(parseSignupMode("closed")).toBe("open");
  });
});
