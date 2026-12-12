"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { parseMedicationInfo, parseRegimen } from "@/lib/medications/form";
import { planRegimenChange } from "@/lib/medications/regimens";
import { isMedicationStatus } from "@/lib/medications/status";
import { getCurrentPet } from "@/lib/pet";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

export type ActionResult =
  | { ok: true; message?: string; redirectTo?: string }
  | { ok: false; error: string };

const errors = t.medications.errors;

function revalidateMedication(id?: string) {
  revalidatePath("/");
  revalidatePath("/medications");
  if (id) revalidatePath(`/medications/${id}`);
}

export async function createMedication(formData: FormData): Promise<ActionResult> {
  const info = parseMedicationInfo(formData);
  if (!info.ok) return { ok: false, error: errors[info.error] };
  const regimen = parseRegimen(formData);
  if (!regimen.ok) return { ok: false, error: errors[regimen.error] };

  const { supabase, pet } = await getCurrentPet();
  if (!pet) return { ok: false, error: errors.saveFailed };

  const { data: medication, error } = await supabase
    .from("medications")
    .insert({ ...info.value, pet_id: pet.id })
    .select("id")
    .single();
  if (error) {
    console.error("Failed to create medication", errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }

  const { error: regimenError } = await supabase
    .from("medication_regimens")
    .insert({ ...regimen.value, medication_id: medication.id });
  if (regimenError) {
    console.error("Failed to create first regimen; rolling back medication", errorSummary(regimenError));
    const { error: rollbackError } = await supabase.from("medications").delete().eq("id", medication.id);
    if (rollbackError) console.error("Rollback failed; medication without regimen", medication.id, errorSummary(rollbackError));
    return { ok: false, error: errors.saveFailed };
  }

  revalidateMedication();
  return { ok: true, redirectTo: `/medications/${medication.id}` };
}

export async function updateMedication(id: string, formData: FormData): Promise<ActionResult> {
  const info = parseMedicationInfo(formData);
  if (!info.ok) return { ok: false, error: errors[info.error] };
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };

  const supabase = await createClient();
  const { data, error } = await supabase.from("medications").update(info.value).eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to update medication", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateMedication(id);
  return { ok: true, message: t.medications.saved };
}

export async function setMedicationStatus(id: string, formData: FormData): Promise<ActionResult> {
  const status = formData.get("status");
  if (!isMedicationStatus(status)) return { ok: false, error: errors.invalidStatus };
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };

  const supabase = await createClient();
  const { data, error } = await supabase.from("medications").update({ status }).eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to update medication status", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateMedication(id);
  return { ok: true, message: t.medications.statusChanged };
}

export async function deleteMedication(id: string): Promise<{ error: string }> {
  if (!isUuid(id)) return { error: errors.deleteFailed };
  const supabase = await createClient();
  const { data, error } = await supabase.from("medications").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to delete medication", id, errorSummary(error));
    return { error: errors.deleteFailed };
  }
  revalidateMedication();
  redirect("/medications");
}

/** Start a new regimen and close the one it replaces the day before. */
export async function changeDose(medicationId: string, formData: FormData): Promise<ActionResult> {
  const regimen = parseRegimen(formData);
  if (!regimen.ok) return { ok: false, error: errors[regimen.error] };
  if (!isUuid(medicationId)) return { ok: false, error: errors.saveFailed };

  const supabase = await createClient();
  const { data: existing, error: loadError } = await supabase
    .from("medication_regimens")
    .select("id, starts_on, ends_on")
    .eq("medication_id", medicationId);
  if (loadError) {
    console.error("Failed to load regimens", medicationId, errorSummary(loadError));
    return { ok: false, error: errors.saveFailed };
  }

  const plan = planRegimenChange(existing, regimen.value.starts_on);
  if (!plan.ok) return { ok: false, error: errors[plan.error] };

  const previous = plan.close ? existing.find((r) => r.id === plan.close!.id) : undefined;
  if (plan.close) {
    const { data, error } = await supabase
      .from("medication_regimens")
      .update({ ends_on: plan.close.ends_on })
      .eq("id", plan.close.id)
      .select("id")
      .maybeSingle();
    if (error || !data) {
      console.error("Failed to close previous regimen", plan.close.id, errorSummary(error));
      return { ok: false, error: errors.saveFailed };
    }
  }

  const { error: insertError } = await supabase
    .from("medication_regimens")
    .insert({ ...regimen.value, medication_id: medicationId });
  if (insertError) {
    console.error("Failed to insert new regimen", medicationId, errorSummary(insertError));
    if (plan.close && previous) {
      const { error: revertError } = await supabase
        .from("medication_regimens")
        .update({ ends_on: previous.ends_on })
        .eq("id", previous.id);
      if (revertError) console.error("Failed to reopen previous regimen", previous.id, errorSummary(revertError));
    }
    return { ok: false, error: errors.saveFailed };
  }

  revalidateMedication(medicationId);
  return { ok: true, message: t.medications.doseChanged };
}
