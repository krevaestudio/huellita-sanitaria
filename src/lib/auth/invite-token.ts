import { isInviteToken } from "@/lib/pets/invites";
import { safeNextPath } from "./next-path";

/** Message the `hook_before_user_created` auth hook returns when signup needs an invite. */
export const SIGNUP_REQUIRES_INVITE = "signup_requires_invite";

/**
 * Invite token carried by a `next` parameter of the form `/invitacion/<64 hex>`, or null.
 * `/invite/<64 hex>`, the old URL, still counts: redirects do not rewrite a `next` already sent.
 * Sent as signup metadata so the auth hook can allow the signup in invite-only mode.
 */
export function inviteTokenFromNext(value: unknown): string | null {
  const next = safeNextPath(value);
  const path = next.split(/[?#]/, 1)[0];
  const match = /^\/(?:invitacion|invite)\/([^/]+)$/.exec(path);
  return match && isInviteToken(match[1]) ? match[1] : null;
}

export function isSignupRequiresInvite(error: { message?: string }): boolean {
  return error.message === SIGNUP_REQUIRES_INVITE;
}

export type SignupMode = "open" | "invite_only";

/**
 * Normalizes the value of `get_signup_mode()`. Unknown values (or a failed lookup) count as
 * open: the page then shows the form, and the auth hook still enforces the real mode.
 */
export function parseSignupMode(value: unknown): SignupMode {
  return value === "invite_only" ? "invite_only" : "open";
}
