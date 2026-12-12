/** Invite tokens are 64 lowercase hex characters (see `pet_invites.token` in 0006_multi_pet.sql). */
const TOKEN_RE = /^[0-9a-f]{64}$/;

export function isInviteToken(value: string): boolean {
  return TOKEN_RE.test(value);
}

export type InviteErrorKey = "notFound" | "used" | "expired" | "failed";

/** Maps the stable error codes raised by `accept_pet_invite` to copy keys. */
export function inviteErrorKey(message: string | undefined): InviteErrorKey {
  switch (message) {
    case "invite_not_found":
      return "notFound";
    case "invite_used":
      return "used";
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

/** Public origin of the current request (behind a proxy, from the forwarded headers). */
export function requestOrigin(headers: Headers): string | null {
  const host = first(headers.get("x-forwarded-host")) ?? first(headers.get("host"));
  if (!host) return null;
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const proto = first(headers.get("x-forwarded-proto")) ?? (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}

export function inviteUrl(origin: string, token: string): string {
  return `${origin}/invite/${token}`;
}
