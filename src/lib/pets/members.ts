/** Roles of `pet_members.role` (see 0009_access_and_integrity.sql). */
export type PetRole = "owner" | "caregiver";

export function isPetRole(value: unknown): value is PetRole {
  return value === "owner" || value === "caregiver";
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
