// Supabase Auth error codes (AuthError.code) mapped to copy keys for the account forms.

export type PasswordChangeErrorKey =
  | "needsCode"
  | "invalidCode"
  | "samePassword"
  | "weakPassword"
  | "needsMfa"
  | "wrongCurrent"
  | "currentRequired"
  | "rateLimited"
  | "failed";

export function passwordChangeErrorKey(code: string | undefined): PasswordChangeErrorKey {
  switch (code) {
    // `secure_password_change`: the session is older than 24 h, so an emailed code is required.
    case "reauthentication_needed":
    case "reauth_nonce_missing":
      return "needsCode";
    case "reauthentication_not_valid":
      return "invalidCode";
    case "same_password":
      return "samePassword";
    case "weak_password":
      return "weakPassword";
    case "insufficient_aal":
      return "needsMfa";
    // `require_current_password`.
    case "current_password_invalid":
      return "wrongCurrent";
    case "current_password_required":
      return "currentRequired";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "rateLimited";
    default:
      return "failed";
  }
}

export type PasswordResetErrorKey = "samePassword" | "weakPassword" | "needsMfa" | "linkExpired" | "failed";

export function passwordResetErrorKey(code: string | undefined): PasswordResetErrorKey {
  switch (code) {
    case "same_password":
      return "samePassword";
    case "weak_password":
      return "weakPassword";
    case "insufficient_aal":
      return "needsMfa";
    case "session_not_found":
    case "session_expired":
      return "linkExpired";
    default:
      return "failed";
  }
}

export type MfaErrorKey = "invalidCode" | "codeExpired" | "needsMfa" | "unavailable" | "failed";

export function mfaErrorKey(code: string | undefined): MfaErrorKey {
  switch (code) {
    case "mfa_verification_failed":
      return "invalidCode";
    case "mfa_challenge_expired":
      return "codeExpired";
    case "insufficient_aal":
      return "needsMfa";
    case "mfa_totp_enroll_not_enabled":
    case "mfa_totp_verify_not_enabled":
      return "unavailable";
    default:
      return "failed";
  }
}

export type ResetRequestOutcome = "sent" | "rateLimited" | "failed";

/**
 * Result shown for a password reset request that Supabase refused. Its per-email limit
 * (`max_frequency`) only applies to existing accounts, so it answers like a sent link: otherwise
 * a second quick request would reveal whether the email has an account.
 */
export function resetRequestOutcome(code: string | undefined): ResetRequestOutcome {
  switch (code) {
    case "over_email_send_rate_limit":
      return "sent";
    case "over_request_rate_limit":
      return "rateLimited";
    default:
      return "failed";
  }
}
