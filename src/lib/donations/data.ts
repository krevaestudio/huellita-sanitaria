import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { errorSummary } from "@/lib/security/log";

type Client = SupabaseClient<Database>;

// The public columns only: created_by is not readable by clients (0015_donations.sql).
export const DONATION_COLUMNS = "id, donor_name, amount, currency, donated_on";

export type DonationRow = { id: string; donor_name: string | null; amount: number; currency: string; donated_on: string };

/** The donations, newest first (all of them, or the latest `limit`); null when the query failed (already logged). */
export async function listDonations(supabase: Client, limit?: number): Promise<DonationRow[] | null> {
  let query = supabase
    .from("donations")
    .select(DONATION_COLUMNS)
    .order("donated_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (limit !== undefined) query = query.limit(limit);
  const { data, error } = await query;
  if (error) {
    console.error("Failed to load donations", errorSummary(error));
    return null;
  }
  return data;
}
