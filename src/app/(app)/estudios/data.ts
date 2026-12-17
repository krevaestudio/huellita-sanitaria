import type { PetContext } from "@/lib/pet";
import type { Tables } from "@/lib/supabase/database.types";
import { errorSummary } from "@/lib/security/log";
import { fetchAllRows } from "@/lib/supabase/all-rows";

type Supabase = PetContext["supabase"];

export type LabResult = Pick<
  Tables<"lab_results">,
  | "id"
  | "document_id"
  | "sampled_on"
  | "panel"
  | "analyte"
  | "analyte_code"
  | "value_numeric"
  | "value_text"
  | "unit"
  | "ref_low"
  | "ref_high"
  | "ref_text"
  | "flag"
  | "method"
  | "lab"
>;

export const RESULT_COLUMNS =
  "id, document_id, sampled_on, panel, analyte, analyte_code, value_numeric, value_text, unit, ref_low, ref_high, ref_text, flag, method, lab";

export type StudyOrder = Pick<
  Tables<"study_orders">,
  | "id"
  | "title"
  | "studies"
  | "requested_on"
  | "valid_from"
  | "requested_by"
  | "instructions"
  | "status"
  | "request_document_id"
  | "result_document_id"
>;

export const ORDER_COLUMNS =
  "id, title, studies, requested_on, valid_from, requested_by, instructions, status, request_document_id, result_document_id";

export type DocumentOption = Pick<Tables<"documents">, "id" | "title" | "document_date" | "kind">;

/** Results in entry order: newest sample first, then panel, then as typed. */
export async function loadResults(supabase: Supabase, petId: string): Promise<LabResult[] | null> {
  const { data, error } = await fetchAllRows((from, to) =>
    supabase
      .from("lab_results")
      .select(RESULT_COLUMNS, { count: "exact" })
      .eq("pet_id", petId)
      .order("sampled_on", { ascending: false })
      .order("panel", { ascending: true, nullsFirst: true })
      .order("created_at", { ascending: true })
      .order("id")
      .range(from, to),
  );
  if (error) {
    console.error("Failed to load lab results", errorSummary(error));
    return null;
  }
  return data;
}

export async function loadOrders(supabase: Supabase, petId: string): Promise<StudyOrder[] | null> {
  const { data, error } = await supabase
    .from("study_orders")
    .select(ORDER_COLUMNS)
    .eq("pet_id", petId)
    .order("valid_from", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load study orders", errorSummary(error));
    return null;
  }
  return data;
}

export async function loadDocumentOptions(supabase: Supabase, petId: string): Promise<DocumentOption[] | null> {
  const { data, error } = await supabase
    .from("documents")
    .select("id, title, document_date, kind")
    .eq("pet_id", petId)
    .order("document_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Failed to load documents", errorSummary(error));
    return null;
  }
  return data;
}
