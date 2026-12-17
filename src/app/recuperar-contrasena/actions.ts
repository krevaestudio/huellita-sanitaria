"use server";

import { resetRequestOutcome } from "@/lib/auth/account-errors";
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
    const outcome = resetRequestOutcome(error.code);
    if (outcome === "sent") return { error: null, sentTo: email };
    if (outcome === "failed") console.error("Password reset request failed", errorSummary(error));
    return { error: errors[outcome], sentTo: null };
  }
  return { error: null, sentTo: email };
}
