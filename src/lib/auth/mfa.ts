import { safeNextPath } from "./next-path";

/** Page that asks for the authenticator code after the password. */
export const MFA_CHALLENGE_PATH = "/iniciar-sesion/verificacion";

/** A TOTP code: six digits; spaces (as authenticator apps show them) are ignored. */
export function parseTotpCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.replace(/\s+/g, "");
  return /^\d{6}$/.test(code) ? code : null;
}

/** True when the user (as returned by Supabase Auth) has a verified second factor. */
export function hasVerifiedFactor(user: { factors?: { status: string }[] } | null | undefined): boolean {
  return user?.factors?.some((factor) => factor.status === "verified") ?? false;
}

/** The challenge page, coming back to `next` (same-origin only) once the code is accepted. */
export function mfaChallengePath(next: unknown): string {
  return `${MFA_CHALLENGE_PATH}?next=${encodeURIComponent(safeNextPath(next))}`;
}
