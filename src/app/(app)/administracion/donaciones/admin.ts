import { notFound, redirect } from "next/navigation";
import { requireMfaSatisfied } from "@/lib/auth/mfa-server";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";

/**
 * Supabase client for a platform admin page. Signed-out visitors go to sign in, an admin with a
 * second factor is asked for the code, and everyone else gets a 404, so the page is not advertised.
 * Database writes are still checked by RLS; this only decides what to render.
 */
export async function requirePlatformAdmin(next: string) {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/iniciar-sesion");
  await requireMfaSatisfied(supabase, next);
  const { data: isAdmin, error } = await supabase.rpc("is_platform_admin");
  if (error) console.error("Platform admin check failed", errorSummary(error));
  if (!isAdmin) notFound();
  return supabase;
}
