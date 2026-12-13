/** Roles of `pet_members.role` (see 0009_access_and_integrity.sql). */
export type PetRole = "owner" | "caregiver";

export function isPetRole(value: unknown): value is PetRole {
  return value === "owner" || value === "caregiver";
}

/**
 * What the member list shows: the name with a role badge, or only the role when the member has
 * no display name (a badge repeating it, or a generic name next to another role, would confuse).
 */
export function memberDisplay(
  displayName: string | null | undefined,
  role: PetRole,
  roleLabels: Record<PetRole, string>,
): { name: string; badge: string | null } {
  const name = displayName?.trim();
  return name ? { name, badge: roleLabels[role] } : { name: roleLabels[role], badge: null };
}

export type MemberErrorKey =
  | "notOwner"
  | "cannotRemoveSelf"
  | "ownerMustTransfer"
  | "memberNotFound"
  | "alreadyOwner"
  | "inviteUsed"
  | "failed";

/** Maps the stable error codes raised by the membership RPCs to copy keys. */
export function memberErrorKey(message: string | undefined): MemberErrorKey {
  switch (message) {
    case "not_owner":
    case "not_a_member":
      return "notOwner";
    case "cannot_remove_self":
      return "cannotRemoveSelf";
    case "owner_must_transfer":
      return "ownerMustTransfer";
    case "member_not_found":
      return "memberNotFound";
    case "already_owner":
      return "alreadyOwner";
    case "invite_used":
      return "inviteUsed";
    default:
      return "failed";
  }
}
