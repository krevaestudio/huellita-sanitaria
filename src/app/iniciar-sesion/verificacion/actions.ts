"use server";

import { redirect } from "next/navigation";
import { mfaErrorKey } from "@/lib/auth/account-errors";
import { parseTotpCode } from "@/lib/auth/mfa";
import { safeNextPath } from "@/lib/auth/next-path";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

export type MfaChallengeState = { error: string | null };

const errors = t.account.mfaErrors;

/** Checks the authenticator code; on success the session becomes aal2 and continues to `next`. */
export async function verifyMfaChallenge(_prev: MfaChallengeState, formData: FormData): Promise<MfaChallengeState> {
  const code = parseTotpCode(formData.get("code"));
  if (!code) return { error: errors.invalidFormat };

  const supabase = await createClient();
  const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) {
    console.error("Listing MFA factors failed", errorSummary(listError));
    return { error: errors.failed };
  }
  const next = safeNextPath(formData.get("next"));
  // `totp` lists verified factors only. None: nothing to check (e.g. turned off meanwhile).
  const factor = factors.totp[0];
  if (!factor) redirect(next);

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) {
    const key = mfaErrorKey(error.code);
    if (key === "failed") console.error("MFA challenge failed", errorSummary(error));
    return { error: errors[key] };
  }
  redirect(next);
}
