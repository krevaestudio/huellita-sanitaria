export type OrganizationErrorKey =
  | "nameRequired"
  | "nameTooLong"
  | "notAdmin"
  | "notPlatformAdmin"
  | "invalidRole"
  | "invalidStatus"
  | "organizationNotFound"
  | "memberNotFound"
  | "lastAdmin"
  | "cannotRemoveSelf"
  | "notMember"
  | "donationLinkTooLong"
  | "invalidStorageLimit"
  | "notApproved"
  | "inviteUsed"
  | "petNameRequired"
  | "invalidSpecies"
  | "invalidSlug"
  | "slugTaken"
  | "slugRequired"
  | "descriptionTooLong"
  | "invalidWhatsapp"
  | "invalidInstagram"
  | "addressTooLong"
  | "bannerFailed"
  | "failed";

/** Maps the stable error codes raised by the organization RPCs (0016, 0017, 0025) to copy keys. */
export function organizationErrorKey(message: string | undefined): OrganizationErrorKey {
  switch (message) {
    case "organization_name_required":
      return "nameRequired";
    case "organization_name_too_long":
      return "nameTooLong";
    case "not_org_admin":
      return "notAdmin";
    case "not_platform_admin":
      return "notPlatformAdmin";
    case "invalid_organization_role":
      return "invalidRole";
    case "invalid_organization_status":
      return "invalidStatus";
    case "organization_not_found":
      return "organizationNotFound";
    case "member_not_found":
      return "memberNotFound";
    case "last_admin":
      return "lastAdmin";
    case "cannot_remove_self":
      return "cannotRemoveSelf";
    case "not_organization_member":
      return "notMember";
    case "donation_link_too_long":
      return "donationLinkTooLong";
    case "invalid_storage_limit":
      return "invalidStorageLimit";
    case "organization_not_approved":
      return "notApproved";
    case "invite_used":
      return "inviteUsed";
    case "pet_name_required":
      return "petNameRequired";
    case "invalid_species":
      return "invalidSpecies";
    case "invalid_slug":
      return "invalidSlug";
    case "slug_taken":
      return "slugTaken";
    case "slug_required":
      return "slugRequired";
    case "description_too_long":
      return "descriptionTooLong";
    case "invalid_whatsapp":
      return "invalidWhatsapp";
    case "invalid_instagram":
      return "invalidInstagram";
    case "address_too_long":
      return "addressTooLong";
    case "banner_not_found":
      return "bannerFailed";
    default:
      return "failed";
  }
}
