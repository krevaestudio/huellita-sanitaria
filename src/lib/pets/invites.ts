/** Invite tokens are 64 lowercase hex characters (see `pet_invites.token` in 0006_multi_pet.sql). */
const TOKEN_RE = /^[0-9a-f]{64}$/;

export function isInviteToken(value: string): boolean {
  return TOKEN_RE.test(value);
}

export type InviteErrorKey = "notFound" | "used" | "revoked" | "expired" | "failed";

/** Maps the stable error codes raised by `accept_pet_invite` to copy keys. */
export function inviteErrorKey(message: string | undefined): InviteErrorKey {
  switch (message) {
    case "invite_not_found":
      return "notFound";
    case "invite_used":
      return "used";
    case "invite_revoked":
      return "revoked";
    case "invite_expired":
      return "expired";
    default:
      return "failed";
  }
}

function first(value: string | null): string | null {
  const head = value?.split(",")[0]?.trim();
  return head || null;
}

/** Host the visitor asked for (behind a proxy, from the forwarded header). */
export function requestHost(headers: Headers): string | null {
  return first(headers.get("x-forwarded-host")) ?? first(headers.get("host"));
}

/**
 * Public origin of the current request (behind a proxy, from the forwarded headers).
 * Only a fallback: headers can be spoofed, so prefer a configured site URL (see `inviteOrigin`).
 */
export function requestOrigin(headers: Headers): string | null {
  const host = requestHost(headers);
  if (!host) return null;
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const forwarded = first(headers.get("x-forwarded-proto"))?.toLowerCase();
  const proto = forwarded === "http" || forwarded === "https" ? forwarded : isLocal ? "http" : "https";
  return `${proto}://${host}`;
}

/**
 * Normalizes the configured public site URL (e.g. `NEXT_PUBLIC_SITE_URL`) to a bare origin.
 * Returns null unless it is an http(s) URL without credentials, path, query or fragment.
 */
export function resolveSiteUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** Origin for invite links: the configured site URL when valid, otherwise the request origin. */
export function inviteOrigin(siteUrl: string | undefined, headers: Headers): string | null {
  return resolveSiteUrl(siteUrl) ?? requestOrigin(headers);
}

export function inviteUrl(origin: string, token: string): string {
  return `${origin}/invitacion/${token}`;
}
