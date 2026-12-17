"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { t } from "@/lib/i18n";
import { canRemoveRejectedUpload, isUniqueViolation } from "@/lib/documents/cleanup";
import { isUuid, parseMetadata } from "@/lib/documents/metadata";
import { matchesSignature, SIGNATURE_BYTES } from "@/lib/documents/signature";
import { ALLOWED_MIME_TYPES } from "@/lib/documents/validation";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

const BUCKET = "documents";

export type CreateDocumentResult = { ok: true; id: string } | { ok: false; error: string };

/** First bytes of a stored object, read with a short-lived signed URL and a Range request. */
async function readObjectPrefix(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string,
): Promise<Uint8Array | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60);
  if (error || !data) {
    console.error("Failed to sign uploaded object", errorSummary(error));
    return null;
  }
  const response = await fetch(data.signedUrl, {
    headers: { Range: `bytes=0-${SIGNATURE_BYTES - 1}` },
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("Failed to read uploaded object", response.status);
    return null;
  }
  // A server that ignores Range sends the whole file: keep only the prefix.
  return new Uint8Array(await response.arrayBuffer()).subarray(0, SIGNATURE_BYTES);
}

/**
 * Creates the document row for a file the browser already uploaded (uploads go straight to
 * storage: server functions and Vercel functions have small body limits). The file's first bytes
 * must match the declared type, and the metadata must be valid; otherwise, or if the insert fails,
 * the object is deleted, but only when this upload created it: the path comes from the client and
 * could name an existing document.
 */
export async function createDocument(petId: string, storagePath: string, mimeType: string, formData: FormData): Promise<CreateDocumentResult> {
  const errors = t.documents.errors;
  // Same rules as the database checks (0009_access_and_integrity.sql). A path outside the pet
  // folder is never cleaned up, so there is nothing to remove for it.
  if (!isUuid(petId) || !storagePath.startsWith(`${petId}/`)) {
    return { ok: false, error: errors.saveFailed };
  }

  const supabase = await createClient();
  // Only clean up a file this upload created: one directly in the pet folder that no document
  // row references (a client could send the path of an existing document to get it deleted).
  const remove = async () => {
    const { data: existing, error: lookupError } = await supabase
      .from("documents")
      .select("id")
      .eq("storage_path", storagePath)
      .limit(1);
    if (lookupError) console.error("Failed to check rejected upload for pet", petId, errorSummary(lookupError));
    const referenced = lookupError || !existing ? null : existing.length > 0;
    if (!canRemoveRejectedUpload(petId, storagePath, referenced)) return;
    const { error } = await supabase.storage.from(BUCKET).remove([storagePath]);
    if (error) console.error("Failed to remove rejected upload for pet", petId, errorSummary(error));
  };

  // Rejected metadata or type would leave the uploaded file orphaned: remove it as well.
  const parsed = parseMetadata(formData);
  if (!parsed.ok) {
    await remove();
    return { ok: false, error: errors[parsed.error] };
  }
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    await remove();
    return { ok: false, error: errors.saveFailed };
  }

  // Storage RLS only lets members read the pet folder, so this also checks membership.
  const prefix = await readObjectPrefix(supabase, storagePath);
  if (!prefix) return { ok: false, error: errors.uploadFailed };
  if (!matchesSignature(prefix, mimeType)) {
    await remove();
    return { ok: false, error: errors.contentMismatch };
  }

  const { data: row, error } = await supabase
    .from("documents")
    .insert({ ...parsed.value, pet_id: petId, storage_path: storagePath, mime_type: mimeType })
    .select("id")
    .single();
  if (error || !row) {
    console.error("Document row insert failed for pet", petId, errorSummary(error));
    // A unique violation means another document already owns this path: never delete it.
    if (!isUniqueViolation(error)) await remove();
    return { ok: false, error: errors.saveFailed };
  }

  revalidatePath("/documentos");
  return { ok: true, id: row.id };
}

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

  revalidatePath("/documentos");
  revalidatePath(`/documentos/${id}`);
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

  revalidatePath("/documentos");
  redirect("/documentos");
}
