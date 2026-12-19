import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

/**
 * Anonymous Supabase client that never touches cookies or sessions, so pages that use it
 * (like the landing's donor list) can stay static and revalidate on a timer.
 * Only for data the `anon` role may read through RLS.
 */
export function createPublicClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
