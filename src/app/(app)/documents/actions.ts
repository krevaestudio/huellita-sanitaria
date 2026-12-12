"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { isUuid, parseMetadata } from "@/lib/documents/metadata";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

export type EditState = { status: "idle" | "saved" | "error"; message: string | null };

export async function updateDocument(id: string, _prev: EditState, formData: FormData): Promise<EditState> {
  const parsed = parseMetadata(formData);
  if (!parsed.ok) return { status: "error", message: t.documents.errors[parsed.error] };
  if (!isUuid(id)) return { status: "error", message: t.documents.errors.saveFailed };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .update(parsed.value)
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    // No row back means RLS hid it or it no longer exists.
    console.error("Failed to update document", id, errorSummary(error));
    return { status: "error", message: t.documents.errors.saveFailed };
  }

  revalidatePath("/documents");
  revalidatePath(`/documents/${id}`);
  return { status: "saved", message: t.documents.saved };
}

export async function deleteDocument(id: string): Promise<{ error: string }> {
  if (!isUuid(id)) return { error: t.documents.errors.deleteFailed };

  const supabase = await createClient();
  // Delete the row first: if the storage removal then fails we only leave an
  // unreachable orphan object, never a row pointing at a missing file.
  const { data: doc, error } = await supabase
    .from("documents")
    .delete()
    .eq("id", id)
    .select("storage_path")
    .maybeSingle();
  if (error || !doc) {
    console.error("Failed to delete document", id, errorSummary(error));
    return { error: t.documents.errors.deleteFailed };
  }

  const { error: storageError } = await supabase.storage.from("documents").remove([doc.storage_path]);
  if (storageError) {
    console.error("Document row deleted but storage object remains", id, errorSummary(storageError));
  }

  revalidatePath("/documents");
  redirect("/documents");
}
