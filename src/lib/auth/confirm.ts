import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "./next-path";

/** Email link types `verifyOtp({ type, token_hash })` accepts. */
const EMAIL_OTP_TYPES: readonly EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (EMAIL_OTP_TYPES as readonly string[]).includes(value);
}

/**
 * `emailRedirectTo` for sign-up: the confirmation email links to `/auth/confirm` on this site
 * (see supabase/templates/confirmation.html), which then continues to `next`.
 */
export function confirmRedirectUrl(origin: string, next: unknown): string {
  return `${origin}/auth/confirm?next=${encodeURIComponent(safeNextPath(next))}`;
}

export type ConfirmParams = { tokenHash: string; type: EmailOtpType; next: string };

/** Query of an `/auth/confirm` link, or null when the token or type is missing or unknown. */
export function parseConfirmParams(params: URLSearchParams): ConfirmParams | null {
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  if (!tokenHash || !isEmailOtpType(type)) return null;
  return { tokenHash, type, next: safeNextPath(params.get("next")) };
}
