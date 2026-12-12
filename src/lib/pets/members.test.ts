import { describe, expect, it } from "vitest";
import { isPetRole, memberErrorKey } from "./members";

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
