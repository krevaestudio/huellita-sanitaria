import type { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

type Client = Awaited<ReturnType<typeof createClient>>;

// The public columns only: created_by is not readable by clients (0015_donations.sql).
export const DONATION_COLUMNS = "id, donor_name, amount, currency, donated_on";

export type DonationRow = { id: string; donor_name: string | null; amount: number; currency: string; donated_on: string };

/** Every donation, newest first; null when the query failed (already logged). */
export async function listDonations(supabase: Client): Promise<DonationRow[] | null> {
  const { data, error } = await supabase
    .from("donations")
    .select(DONATION_COLUMNS)
    .order("donated_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load donations", errorSummary(error));
    return null;
  }
  return data;
}
