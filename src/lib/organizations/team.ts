import { isUuid } from "@/lib/documents/metadata";
import { isInviteToken } from "@/lib/pets/invites";

export const ORGANIZATION_ROLES = ["admin", "vet", "volunteer"] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export const ORGANIZATION_STATUSES = ["pending", "approved", "rejected"] as const;
export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export function isOrganizationRole(value: unknown): value is OrganizationRole {
  return typeof value === "string" && (ORGANIZATION_ROLES as readonly string[]).includes(value);
}

export function isOrganizationStatus(value: unknown): value is OrganizationStatus {
  return typeof value === "string" && (ORGANIZATION_STATUSES as readonly string[]).includes(value);
}

/** Limits mirror the `organizations` check constraints (0016, 0017). */
export const MAX_ORGANIZATION_NAME_LENGTH = 80;
export const MAX_DONATION_LINK_LENGTH = 200;

export function parseOrganizationName(
  value: unknown,
): { ok: true; value: string } | { ok: false; error: "nameRequired" | "nameTooLong" } {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name) return { ok: false, error: "nameRequired" };
  if (name.length > MAX_ORGANIZATION_NAME_LENGTH) return { ok: false, error: "nameTooLong" };
  return { ok: true, value: name };
}

export function parseOrganizationRole(
  value: unknown,
): { ok: true; value: OrganizationRole } | { ok: false; error: "invalidRole" } {
  return isOrganizationRole(value) ? { ok: true, value } : { ok: false, error: "invalidRole" };
}

/** Blank clears the link (null). */
export function parseDonationLinkInput(
  value: unknown,
): { ok: true; value: string | null } | { ok: false; error: "donationLinkTooLong" } {
  const link = typeof value === "string" ? value.trim() : "";
  if (link.length > MAX_DONATION_LINK_LENGTH) return { ok: false, error: "donationLinkTooLong" };
  return { ok: true, value: link || null };
}

/** Same 64 lowercase hex characters as pet invites (see `organization_invites.token`, 0017). */
export function parseOrganizationToken(value: string): string | null {
  return isInviteToken(value) ? value : null;
}

export function organizationInvitePath(token: string): string {
  return `/invitacion-organizacion/${token}`;
}

export function organizationInviteUrl(origin: string, token: string): string {
  return `${origin}${organizationInvitePath(token)}`;
}

export type OrganizationRow = { id: string; name: string; status: string; created_at: string };

const STATUS_RANK: Record<string, number> = { pending: 0, approved: 1, rejected: 2 };

/** Pending first (they wait for a decision), then approved, then rejected; newest first within each. */
export function sortForApproval<T extends OrganizationRow>(organizations: readonly T[]): T[] {
  return [...organizations].sort(
    (a, b) =>
      (STATUS_RANK[a.status] ?? 3) - (STATUS_RANK[b.status] ?? 3) ||
      b.created_at.localeCompare(a.created_at),
  );
}

/** Reads the "belongs to" field of the new-pet form: `me` (or blank) or an organization id. */
export function parseOwnerChoice(value: unknown): { ok: true; organizationId: string | null } | { ok: false } {
  const choice = typeof value === "string" ? value.trim() : "";
  if (choice === "" || choice === "me") return { ok: true, organizationId: null };
  return isUuid(choice) ? { ok: true, organizationId: choice } : { ok: false };
}

/**
 * Team lists have no names or emails (organization_members holds none), so members show as
 * "You" or their role, numbered when several others share it.
 */
export function memberLabels(
  members: readonly { user_id: string; role: string }[],
  selfId: string,
  roleLabels: Record<OrganizationRole, string>,
  youLabel: string,
): string[] {
  const totals = new Map<string, number>();
  for (const member of members) {
    if (member.user_id !== selfId) totals.set(member.role, (totals.get(member.role) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  return members.map((member) => {
    if (member.user_id === selfId) return youLabel;
    const base = isOrganizationRole(member.role) ? roleLabels[member.role] : member.role;
    if ((totals.get(member.role) ?? 0) < 2) return base;
    const index = (seen.get(member.role) ?? 0) + 1;
    seen.set(member.role, index);
    return `${base} ${index}`;
  });
}
