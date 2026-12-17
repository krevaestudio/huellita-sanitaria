"use server";

import { revalidatePath } from "next/cache";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { fill } from "@/lib/medications/text";
import { parseOrderCompletion, parseStudyOrder } from "@/lib/studies/orders";
import { parseResultBatch, parseResultRow, type ResultFormError } from "@/lib/studies/results-form";
import { getCurrentPet } from "@/lib/pet";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../medicacion/actions";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;
const errors = s.errors;

function revalidateStudies() {
  revalidatePath("/");
  revalidatePath("/estudios", "layout");
  revalidatePath("/documentos/[id]", "page");
}

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Defense in depth for the same-pet foreign keys (0009_access_and_integrity.sql): a missing
 * document id passes; otherwise the document must exist and belong to `petId`.
 */
async function documentInPet(supabase: Client, documentId: string | null, petId: string): Promise<boolean> {
  if (!documentId) return true;
  const { data, error } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("pet_id", petId)
    .maybeSingle();
  if (error) console.error("Failed to check document pet", documentId, errorSummary(error));
  return Boolean(data);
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
  if (!(await documentInPet(supabase, order.value.request_document_id, pet.id))) {
    return { ok: false, error: errors.invalidDocument };
  }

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
  const { data: order, error: orderError } = await supabase
    .from("study_orders")
    .select("pet_id")
    .eq("id", id)
    .maybeSingle();
  if (orderError || !order) {
    console.error("Failed to load study order", id, errorSummary(orderError));
    return { ok: false, error: errors.saveFailed };
  }
  if (!(await documentInPet(supabase, completion.value.result_document_id, order.pet_id))) {
    return { ok: false, error: errors.invalidDocument };
  }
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

  // Every row of a batch shares one document.
  if (!(await documentInPet(supabase, batch.value[0]?.document_id ?? null, pet.id))) {
    return { ok: false, error: errors.invalidDocument };
  }
  const rows = batch.value.map((row) => ({ ...row, pet_id: pet.id }));
  const { data, error } = await supabase.from("lab_results").insert(rows).select("id");
  if (error || data.length !== rows.length) {
    console.error("Failed to insert lab results", errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }
  revalidateStudies();
  return { ok: true, message: s.entry.saved, redirectTo: `/documentos/${rows[0].document_id}` };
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
  return { ok: true, redirectTo: data.document_id ? `/documentos/${data.document_id}` : "/estudios" };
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
