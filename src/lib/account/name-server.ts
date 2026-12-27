import { errorSummary } from "@/lib/security/log";
import type { createClient } from "@/lib/supabase/server";
import { parseAccountName, type NameErrorKey } from "./name";

type Client = Awaited<ReturnType<typeof createClient>>;

/** The caller's name, or null when they have not set one (or it could not be read). */
export async function getMyName(supabase: Client): Promise<string | null> {
  const { data, error } = await supabase.rpc("get_my_name");
  if (error) console.error("Failed to load the account name", errorSummary(error));
  return data ?? null;
}

/** Saves the caller's name. Returns the error to show, or null. */
export async function saveMyName(supabase: Client, value: unknown): Promise<NameErrorKey | null> {
  const parsed = parseAccountName(value);
  if (!parsed.ok) return parsed.error;
  const { error } = await supabase.rpc("set_my_name", { p_name: parsed.value });
  if (!error) return null;
  if (error.message === "invalid_name") return "invalid";
  console.error("Failed to save the account name", errorSummary(error));
  return "failed";
}

/**
 * Sharing a pet needs a name, so everyone in it can tell who is who. `value` is what the form sent
 * (null or undefined when it did not ask, because the account already has one).
 */
export async function requireMyName(supabase: Client, value: unknown): Promise<NameErrorKey | null> {
  if (value !== null && value !== undefined) return saveMyName(supabase, value);
  return (await getMyName(supabase)) ? null : "missing";
}
