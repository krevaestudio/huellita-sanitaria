"use server";

import { isValidEmail } from "@/lib/auth/signup";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

export type ForgotPasswordState = { error: string | null; sentTo: string | null };

const errors = t.auth.forgotErrors;

/**
 * Emails a password reset link (supabase/templates/recovery.html). Supabase answers the same for
 * unknown emails, so the page never reveals which emails have an account.
 */
export async function requestPasswordReset(_prev: ForgotPasswordState, formData: FormData): Promise<ForgotPasswordState> {
  const value = formData.get("email");
  const email = typeof value === "string" ? value.trim() : "";
  if (!isValidEmail(email)) return { error: errors.invalidEmail, sentTo: null };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) {
    if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
      return { error: errors.rateLimited, sentTo: null };
    }
    console.error("Password reset request failed", errorSummary(error));
    return { error: errors.failed, sentTo: null };
  }
  return { error: null, sentTo: email };
}
