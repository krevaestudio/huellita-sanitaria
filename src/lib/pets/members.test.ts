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
  const labels = { owner: "Dueño", caregiver: "Cuidador" };

  it("shows only the role when the member has no name", () => {
    expect(memberDisplay(null, "owner", labels)).toEqual({ name: "Dueño", badge: null });
    expect(memberDisplay("  ", "caregiver", labels)).toEqual({ name: "Cuidador", badge: null });
  });

  it("shows the name with the role badge when the member has a name", () => {
    expect(memberDisplay("Ana", "owner", labels)).toEqual({ name: "Ana", badge: "Dueño" });
    expect(memberDisplay("Luis", "caregiver", labels)).toEqual({ name: "Luis", badge: "Cuidador" });
  });
});
