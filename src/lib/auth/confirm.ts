import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "./next-path";

/** Email link types `verifyOtp({ type, token_hash })` accepts. */
const EMAIL_OTP_TYPES: readonly EmailOtpType[] = ["signup", "invite", "magiclink", "recovery", "email_change", "email"];

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (EMAIL_OTP_TYPES as readonly string[]).includes(value);
}

/**
 * `emailRedirectTo` for sign-up: where to land after confirming. The confirmation email links to
 * `{{ .SiteURL }}/autenticacion/confirmar` and passes this URL as `next={{ .RedirectTo }}` (see
 * supabase/templates/confirmation.html). When GoTrue rejects it, `{{ .RedirectTo }}` falls back to
 * the site URL, which still yields a working link that lands on the home page.
 */
export function confirmRedirectUrl(origin: string, next: unknown): string {
  return `${origin}${safeNextPath(next)}`;
}

/**
 * `next` of an `/autenticacion/confirmar` link as a same-origin relative path. The template sends an
 * absolute URL ({{ .RedirectTo }}): only its path, query and hash are kept, so the redirect can
 * never leave this site whatever host the URL names.
 */
function confirmNextPath(value: string | null): string {
  if (value !== null && /^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      return safeNextPath(`${url.pathname}${url.search}${url.hash}`);
    } catch {
      return "/";
    }
  }
  return safeNextPath(value);
}

export type ConfirmParams = { tokenHash: string; type: EmailOtpType; next: string };

/** Query of an `/autenticacion/confirmar` link, or null when the token or type is missing or unknown. */
export function parseConfirmParams(params: URLSearchParams): ConfirmParams | null {
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  if (!tokenHash || !isEmailOtpType(type)) return null;
  return { tokenHash, type, next: confirmNextPath(params.get("next")) };
}

/** Where `/autenticacion/confirmar` sends a link it could not verify (expired or already used). */
export function confirmFailurePath(type: string | null): string {
  return type === "recovery" ? "/recuperar-contrasena?link=expired" : "/iniciar-sesion?confirm=failed";
}
