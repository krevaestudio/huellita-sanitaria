import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { parseConfirmParams } from "@/lib/auth/confirm";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

/**
 * Email confirmation link target (see supabase/templates/confirmation.html). Verifying the token
 * hash on the server works from any browser and stores the session in cookies, unlike the
 * default PKCE link, which only works in the browser that signed up.
 */
export async function GET(request: NextRequest) {
  const params = parseConfirmParams(request.nextUrl.searchParams);
  if (params) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: params.type, token_hash: params.tokenHash });
    // `next` is already a same-origin relative path (safeNextPath).
    if (!error) redirect(params.next);
    console.error("Email confirmation failed", errorSummary(error));
  }
  redirect("/login?confirm=failed");
}
