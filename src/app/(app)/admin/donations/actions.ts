"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/documents/metadata";
import { parseDonation, type Donation } from "@/lib/donations/donation";
import { t } from "@/lib/i18n";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../../medications/actions";

const errors = t.adminDonations.errors;

// Only platform admins can write (RLS in 0015_donations.sql); for anyone else the write matches
// no row and reports a failure.

function toRow(value: Donation) {
  return { donor_name: value.donorName, amount: value.amount, currency: value.currency, donated_on: value.donatedOn };
}

function revalidateDonations() {
  revalidatePath("/donate");
  revalidatePath("/admin/donations");
}

export async function addDonation(formData: FormData): Promise<ActionResult> {
  const parsed = parseDonation(formData);
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const supabase = await createClient();
  const { data, error } = await supabase.from("donations").insert(toRow(parsed.value)).select("id").maybeSingle();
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
  const { data, error } = await supabase.from("donations").update(toRow(parsed.value)).eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to update donation", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateDonations();
  return { ok: true, redirectTo: "/admin/donations" };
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
