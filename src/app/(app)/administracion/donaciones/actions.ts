"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/documents/metadata";
import { parseDonation, toDonationRow } from "@/lib/donations/donation";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../../medicacion/actions";

const errors = t.adminDonations.errors;

// Only platform admins can write (RLS in 0015_donations.sql); for anyone else the write matches
// no row and reports a failure.

function revalidateDonations() {
  revalidatePath("/donar");
  revalidatePath("/administracion/donaciones");
}

export async function addDonation(formData: FormData): Promise<ActionResult> {
  const parsed = parseDonation(formData);
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const supabase = await createClient();
  const { data, error } = await supabase.from("donations").insert(toDonationRow(parsed.value)).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to add donation", errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateDonations();
  return { ok: true, message: t.adminDonations.added };
}

export async function updateDonation(id: string, formData: FormData): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };
  const parsed = parseDonation(formData);
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const supabase = await createClient();
  const { data, error } = await supabase.from("donations").update(toDonationRow(parsed.value)).eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to update donation", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateDonations();
  return { ok: true, redirectTo: "/administracion/donaciones" };
}

export async function deleteDonation(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: errors.deleteFailed };
  const supabase = await createClient();
  const { data, error } = await supabase.from("donations").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to delete donation", id, errorSummary(error));
    return { ok: false, error: errors.deleteFailed };
  }
  revalidateDonations();
  return { ok: true };
}
