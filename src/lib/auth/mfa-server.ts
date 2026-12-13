import { redirect } from "next/navigation";
import type { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";
import { mfaChallengePath } from "./mfa";

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Sends a session that still owes the second factor (aal1 with a verified factor) to the code
 * page, coming back to `next`. The database enforces the same rule (0012_mfa_enforcement.sql);
 * this only shows the right screen instead of empty pages.
 */
export async function requireMfaSatisfied(supabase: Client, next: string): Promise<void> {
  const { data, error } = await supabase.rpc("mfa_satisfied");
  if (error) {
    console.error("MFA check failed", errorSummary(error));
    return;
  }
  if (data === false) redirect(mfaChallengePath(next));
}
