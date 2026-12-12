"use server";

import { revalidatePath } from "next/cache";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { fill } from "@/lib/medications/text";
import { parseOrderCompletion, parseStudyOrder } from "@/lib/studies/orders";
import { parseResultBatch, parseResultRow, type ResultFormError } from "@/lib/studies/results-form";
import { getCurrentPet } from "@/lib/pet";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../medications/actions";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;
const errors = s.errors;

function revalidateStudies() {
  revalidatePath("/");
  revalidatePath("/studies", "layout");
  revalidatePath("/documents/[id]", "page");
}

function resultError(error: ResultFormError, row?: number): string {
  const message = errors[error];
  return row ? fill(errors.rowError, { row, message }) : message;
}

export async function createStudyOrder(formData: FormData): Promise<ActionResult> {
  const order = parseStudyOrder(formData);
  if (!order.ok) return { ok: false, error: errors[order.error] };

  const { supabase, pet } = await getCurrentPet();
  if (!pet) return { ok: false, error: errors.saveFailed };

  const { error } = await supabase.from("study_orders").insert({ ...order.value, pet_id: pet.id });
  if (error) {
    console.error("Failed to create study order", errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateStudies();
  return { ok: true, message: s.orderCreated };
}

export async function completeStudyOrder(id: string, formData: FormData): Promise<ActionResult> {
  const completion = parseOrderCompletion(formData);
  if (!completion.ok) return { ok: false, error: errors[completion.error] };
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("study_orders")
    .update({ status: "completed", ...completion.value })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    console.error("Failed to complete study order", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateStudies();
  return { ok: true, message: s.completed };
}

export async function cancelStudyOrder(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("study_orders")
    .update({ status: "cancelled" })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    console.error("Failed to cancel study order", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateStudies();
  return { ok: true };
}

/** Insert every row of one lab report in a single request. */
export async function createResults(formData: FormData): Promise<ActionResult> {
  const batch = parseResultBatch(formData);
  if (!batch.ok) return { ok: false, error: resultError(batch.error, batch.row) };

  const { supabase, pet } = await getCurrentPet();
  if (!pet) return { ok: false, error: errors.saveFailed };

  const rows = batch.value.map((row) => ({ ...row, pet_id: pet.id }));
  const { data, error } = await supabase.from("lab_results").insert(rows).select("id");
  if (error || data.length !== rows.length) {
    console.error("Failed to insert lab results", errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateStudies();
  return { ok: true, message: s.entry.saved, redirectTo: `/documents/${rows[0].document_id}` };
}

export async function updateResult(id: string, formData: FormData): Promise<ActionResult> {
  const row = parseResultRow(formData);
  if (!row.ok) return { ok: false, error: resultError(row.error) };
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lab_results")
    .update(row.value)
    .eq("id", id)
    .select("id, document_id")
    .maybeSingle();
  if (error || !data) {
    console.error("Failed to update lab result", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateStudies();
  return { ok: true, redirectTo: data.document_id ? `/documents/${data.document_id}` : "/studies" };
}

export async function deleteResult(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: errors.deleteFailed };
  const supabase = await createClient();
  const { data, error } = await supabase.from("lab_results").delete().eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to delete lab result", id, errorSummary(error));
    return { ok: false, error: errors.deleteFailed };
  }
  revalidateStudies();
  return { ok: true };
}
