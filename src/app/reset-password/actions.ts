"use server";

import { passwordResetErrorKey } from "@/lib/auth/account-errors";
import { MIN_PASSWORD_LENGTH, parseNewPassword } from "@/lib/auth/password";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

export type ResetPasswordState = { error: string | null; done: boolean };

const errors = t.auth.resetErrors;

/**
 * Sets a new password for the session opened by the reset link. Supabase does not ask for the
 * current password after a recovery link (`require_current_password` exempts it).
 */
export async function resetPassword(_prev: ResetPasswordState, formData: FormData): Promise<ResetPasswordState> {
  const parsed = parseNewPassword(formData);
  if (!parsed.ok) return { error: fill(errors[parsed.error], { min: MIN_PASSWORD_LENGTH }), done: false };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.value });
  if (error) {
    const key = passwordResetErrorKey(error.code);
    if (key === "failed") console.error("Password reset failed", errorSummary(error));
    return { error: errors[key], done: false };
  }
  return { error: null, done: true };
}
