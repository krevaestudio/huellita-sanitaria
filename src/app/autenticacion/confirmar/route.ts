import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { confirmFailurePath, parseConfirmParams } from "@/lib/auth/confirm";
import { hasVerifiedFactor, mfaChallengePath } from "@/lib/auth/mfa";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

/**
 * Email link target for sign-up confirmation and password reset (see supabase/templates). Verifying the token
 * hash on the server works from any browser and stores the session in cookies, unlike the
 * default PKCE link, which only works in the browser that signed up.
 */
export async function GET(request: NextRequest) {
  const params = parseConfirmParams(request.nextUrl.searchParams);
  if (params) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type: params.type, token_hash: params.tokenHash });
    // `next` is already a same-origin relative path (safeNextPath). A user with a second factor
    // (e.g. opening a password reset link) enters the authenticator code first.
    if (!error) redirect(hasVerifiedFactor(data.user) ? mfaChallengePath(params.next) : params.next);
    console.error("Email confirmation failed", errorSummary(error));
  }
  redirect(confirmFailurePath(request.nextUrl.searchParams.get("type")));
}
