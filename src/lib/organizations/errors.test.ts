import { describe, expect, it } from "vitest";
import { organizationErrorKey } from "./errors";

describe("organizationErrorKey", () => {
  it.each([
    ["organization_name_required", "nameRequired"],
    ["organization_name_too_long", "nameTooLong"],
    ["not_org_admin", "notAdmin"],
    ["not_platform_admin", "notPlatformAdmin"],
    ["invalid_organization_role", "invalidRole"],
    ["invalid_organization_status", "invalidStatus"],
    ["organization_not_found", "organizationNotFound"],
    ["member_not_found", "memberNotFound"],
    ["last_admin", "lastAdmin"],
    ["cannot_remove_self", "cannotRemoveSelf"],
    ["not_organization_member", "notMember"],
    ["donation_link_too_long", "donationLinkTooLong"],
    ["invalid_storage_limit", "invalidStorageLimit"],
    ["organization_not_approved", "notApproved"],
    ["invite_used", "inviteUsed"],
    ["pet_name_required", "petNameRequired"],
    ["invalid_species", "invalidSpecies"],
    ["invalid_slug", "invalidSlug"],
    ["slug_taken", "slugTaken"],
    ["slug_required", "slugRequired"],
    ["description_too_long", "descriptionTooLong"],
    ["invalid_whatsapp", "invalidWhatsapp"],
    ["invalid_instagram", "invalidInstagram"],
    ["address_too_long", "addressTooLong"],
    ["banner_not_found", "bannerFailed"],
  ] as const)("maps %s to %s", (message, key) => {
    expect(organizationErrorKey(message)).toBe(key);
  });

  it("treats anything else as a generic failure", () => {
    expect(organizationErrorKey("not_authenticated")).toBe("failed");
    expect(organizationErrorKey("permission denied for table x")).toBe("failed");
    expect(organizationErrorKey(undefined)).toBe("failed");
  });
});
