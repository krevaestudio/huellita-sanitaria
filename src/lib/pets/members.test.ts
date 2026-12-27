import { describe, expect, it } from "vitest";
import { isPetRole, memberDisplay, memberErrorKey } from "./members";

describe("memberErrorKey", () => {
  it.each([
    ["not_owner", "notOwner"],
    ["not_a_member", "notOwner"],
    ["cannot_remove_self", "cannotRemoveSelf"],
    ["owner_must_transfer", "ownerMustTransfer"],
    ["member_not_found", "memberNotFound"],
    ["already_owner", "alreadyOwner"],
    ["invite_used", "inviteUsed"],
  ] as const)("maps %s to %s", (code, key) => {
    expect(memberErrorKey(code)).toBe(key);
  });

  it("falls back to failed for unknown or missing codes", () => {
    expect(memberErrorKey("boom")).toBe("failed");
    expect(memberErrorKey(undefined)).toBe("failed");
  });
});

describe("isPetRole", () => {
  it("accepts only owner and caregiver", () => {
    expect(isPetRole("owner")).toBe(true);
    expect(isPetRole("caregiver")).toBe(true);
    expect(isPetRole("admin")).toBe(false);
    expect(isPetRole(null)).toBe(false);
  });
});

describe("memberDisplay", () => {
  it("shows the name, with the email next to it when the viewer may see it", () => {
    expect(memberDisplay({ name: "Ana", email: "ana@example.test" })).toEqual({ title: "Ana", email: "ana@example.test" });
    expect(memberDisplay({ name: "Andrés", email: null })).toEqual({ title: "Andrés", email: null });
  });

  it("uses the email as the title when there is no name", () => {
    expect(memberDisplay({ name: null, email: "ana@example.test" })).toEqual({ title: "ana@example.test", email: null });
  });

  it("has no title without a name or email, so the list never shows a role as if it were a name", () => {
    expect(memberDisplay({ name: null, email: null })).toEqual({ title: null, email: null });
  });
});
