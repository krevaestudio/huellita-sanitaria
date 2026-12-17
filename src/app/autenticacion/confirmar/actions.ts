"use server";

import { redirect } from "next/navigation";
import { confirmFailurePath, parseConfirmParams } from "@/lib/auth/confirm";
import { hasVerifiedFactor, mfaChallengePath } from "@/lib/auth/mfa";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

/**
 * Uses an email link: verifying the token hash on the server works from any browser and stores
 * the session in cookies, unlike the default PKCE link, which only works where it was requested.
 */
export async function confirmEmailLink(formData: FormData): Promise<void> {
  const query = new URLSearchParams();
  for (const name of ["token_hash", "type", "next"]) {
    const value = formData.get(name);
    if (typeof value === "string") query.set(name, value);
  }
  const params = parseConfirmParams(query);
  if (params) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type: params.type, token_hash: params.tokenHash });
    // `next` is already a same-origin relative path (safeNextPath). A user with a second factor
    // (e.g. opening a password reset link) enters the authenticator code first.
    if (!error) redirect(hasVerifiedFactor(data.user) ? mfaChallengePath(params.next) : params.next);
    console.error("Email confirmation failed", errorSummary(error));
  }
  redirect(confirmFailurePath(query.get("type")));
}
