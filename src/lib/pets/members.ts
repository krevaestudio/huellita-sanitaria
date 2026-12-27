/** Roles of `pet_members.role` (see 0009_access_and_integrity.sql). */
export type PetRole = "owner" | "caregiver";

export function isPetRole(value: unknown): value is PetRole {
  return value === "owner" || value === "caregiver";
}

/**
 * How the member list identifies a person: their name, with the email as a detail, or the email when
 * they have no name. Null title: neither is available. The role is never a title, it reads as the
 * heading of the rows below it.
 */
export function memberDisplay({ name, email }: { name: string | null; email: string | null }): { title: string | null; email: string | null } {
  return name ? { title: name, email } : { title: email, email: null };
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
