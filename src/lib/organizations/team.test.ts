import { describe, expect, it } from "vitest";
import {
  isOrganizationRole,
  memberLabels,
  parseOwnerChoice,
  isOrganizationStatus,
  organizationInvitePath,
  organizationInviteUrl,
  parseDonationLinkInput,
  parseOrganizationName,
  parseOrganizationRole,
  parseOrganizationToken,
  sortForApproval,
  type OrganizationRow,
} from "./team";

describe("role and status guards", () => {
  it("accepts only the known values", () => {
    expect(isOrganizationRole("admin")).toBe(true);
    expect(isOrganizationRole("vet")).toBe(true);
    expect(isOrganizationRole("volunteer")).toBe(true);
    expect(isOrganizationRole("owner")).toBe(false);
    expect(isOrganizationRole(null)).toBe(false);
    expect(isOrganizationStatus("pending")).toBe(true);
    expect(isOrganizationStatus("approved")).toBe(true);
    expect(isOrganizationStatus("rejected")).toBe(true);
    expect(isOrganizationStatus("deleted")).toBe(false);
  });
});

describe("parseOrganizationName", () => {
  it("trims and requires 1-80 characters", () => {
    expect(parseOrganizationName("  Patitas  ")).toEqual({ ok: true, value: "Patitas" });
    expect(parseOrganizationName("   ")).toEqual({ ok: false, error: "nameRequired" });
    expect(parseOrganizationName(null)).toEqual({ ok: false, error: "nameRequired" });
    expect(parseOrganizationName("a".repeat(80))).toEqual({ ok: true, value: "a".repeat(80) });
    expect(parseOrganizationName("a".repeat(81))).toEqual({ ok: false, error: "nameTooLong" });
  });
});

describe("parseOrganizationRole", () => {
  it("accepts a known role only", () => {
    expect(parseOrganizationRole("vet")).toEqual({ ok: true, value: "vet" });
    expect(parseOrganizationRole("root")).toEqual({ ok: false, error: "invalidRole" });
    expect(parseOrganizationRole(undefined)).toEqual({ ok: false, error: "invalidRole" });
  });
});

describe("parseDonationLinkInput", () => {
  it("trims, and blank clears the link", () => {
    expect(parseDonationLinkInput(" https://x.org/d ")).toEqual({ ok: true, value: "https://x.org/d" });
    expect(parseDonationLinkInput("")).toEqual({ ok: true, value: null });
    expect(parseDonationLinkInput("   ")).toEqual({ ok: true, value: null });
    expect(parseDonationLinkInput(null)).toEqual({ ok: true, value: null });
  });
  it("limits to 200 characters", () => {
    expect(parseDonationLinkInput("a".repeat(200)).ok).toBe(true);
    expect(parseDonationLinkInput("a".repeat(201))).toEqual({ ok: false, error: "donationLinkTooLong" });
  });
});

describe("organization invite links", () => {
  const token = "ab".repeat(32);
  it("builds and recognizes the path", () => {
    expect(organizationInvitePath(token)).toBe(`/invitacion-organizacion/${token}`);
    expect(organizationInviteUrl("https://pets.example", token)).toBe(`https://pets.example/invitacion-organizacion/${token}`);
  });
  it("accepts 64 lowercase hex tokens only", () => {
    expect(parseOrganizationToken(token)).toBe(token);
    expect(parseOrganizationToken(token.toUpperCase())).toBeNull();
    expect(parseOrganizationToken("../x")).toBeNull();
  });
});

describe("sortForApproval", () => {
  const row = (name: string, status: string, created_at: string): OrganizationRow => ({ id: name, name, status, created_at });
  it("lists pending first, then by newest", () => {
    const sorted = sortForApproval([
      row("old-approved", "approved", "2026-01-01T00:00:00Z"),
      row("new-pending", "pending", "2026-03-01T00:00:00Z"),
      row("rejected", "rejected", "2026-04-01T00:00:00Z"),
      row("old-pending", "pending", "2026-02-01T00:00:00Z"),
      row("new-approved", "approved", "2026-05-01T00:00:00Z"),
    ]);
    expect(sorted.map((o) => o.name)).toEqual(["new-pending", "old-pending", "new-approved", "old-approved", "rejected"]);
  });
  it("does not mutate its input", () => {
    const input = [row("a", "approved", "2026-01-01T00:00:00Z"), row("b", "pending", "2026-01-02T00:00:00Z")];
    sortForApproval(input);
    expect(input[0].name).toBe("a");
  });
});

describe("parseOwnerChoice", () => {
  const org = "3f2c1b0a-1111-4222-8333-444455556666";
  it("defaults to a personal pet", () => {
    expect(parseOwnerChoice(null)).toEqual({ ok: true, organizationId: null });
    expect(parseOwnerChoice("")).toEqual({ ok: true, organizationId: null });
    expect(parseOwnerChoice("me")).toEqual({ ok: true, organizationId: null });
  });
  it("accepts an organization id", () => {
    expect(parseOwnerChoice(org)).toEqual({ ok: true, organizationId: org });
  });
  it("rejects anything else", () => {
    expect(parseOwnerChoice("not-an-id")).toEqual({ ok: false });
    expect(parseOwnerChoice(`${org}; drop`)).toEqual({ ok: false });
  });
});

describe("memberLabels", () => {
  const labels = { admin: "Admin", vet: "Vet", volunteer: "Volunteer" };
  const member = (user_id: string, role: string) => ({ user_id, role });
  it("labels the caller and numbers others who share a role", () => {
    const result = memberLabels(
      [member("a", "admin"), member("b", "vet"), member("c", "vet"), member("d", "volunteer"), member("me", "vet")],
      "me",
      labels,
      "You",
    );
    expect(result).toEqual(["Admin", "Vet 1", "Vet 2", "Volunteer", "You"]);
  });
  it("does not number a role held by one other member", () => {
    expect(memberLabels([member("a", "vet"), member("me", "vet")], "me", labels, "You")).toEqual(["Vet", "You"]);
  });
  it("falls back to the raw role for an unknown one", () => {
    expect(memberLabels([member("a", "x")], "me", labels, "You")).toEqual(["x"]);
  });
});
