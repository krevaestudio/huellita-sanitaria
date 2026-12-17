"use server";

import { revalidatePath } from "next/cache";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { MAX_FILE_BYTES } from "@/lib/documents/validation";
import { parseConfirmedExtraction } from "@/lib/extraction/confirm";
import { confirmErrorMessage, pdfErrorMessage, savedMessage } from "@/lib/extraction/messages";
import { readReportFromPdf, type PdfRead } from "@/lib/extraction/pdf/read-report";
import { getCurrentPet } from "@/lib/pet";
import { errorSummary } from "@/lib/security/log";

const x = t.extraction;
const studyErrors = t.studies.errors;

export type SaveExtractionResult = { ok: true; inserted: number; message: string } | { ok: false; error: string };

/** Insert the rows the owner confirmed in the extraction preview, all in one request. */
export async function saveExtractedResults(documentId: string, payload: unknown): Promise<SaveExtractionResult> {
  if (!isUuid(documentId)) return { ok: false, error: x.saveErrors.documentNotFound };
  const confirmed = parseConfirmedExtraction(payload);
  if (!confirmed.ok) return { ok: false, error: confirmErrorMessage(confirmed.error, confirmed.row) };

  const { supabase, pet } = await getCurrentPet();
  if (!pet) return { ok: false, error: studyErrors.saveFailed };

  // RLS already limits documents to the user's household; the pet check keeps rows consistent.
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("pet_id", pet.id)
    .maybeSingle();
  if (docError) {
    console.error("Failed to load document for extraction", documentId, errorSummary(docError));
    return { ok: false, error: studyErrors.saveFailed };
  }
  if (!doc) return { ok: false, error: x.saveErrors.documentNotFound };

  const { sampled_on, lab, rows } = confirmed.value;
  const inserts = rows.map((row) => ({ ...row, pet_id: pet.id, document_id: doc.id, sampled_on, lab }));
  const { data, error } = await supabase.from("lab_results").insert(inserts).select("id");
  if (error || data.length !== inserts.length) {
    console.error("Failed to insert extracted lab results", documentId, errorSummary(error));
    return { ok: false, error: studyErrors.saveFailed };
  }

  revalidatePath(`/documentos/${doc.id}`);
  revalidatePath("/documentos/[id]", "page");
  revalidatePath("/estudios", "layout");
  revalidatePath("/");
  return { ok: true, inserted: data.length, message: savedMessage(data.length) };
}

export type ReadPdfResult = Extract<PdfRead, { ok: true }> | { ok: false; error: string };

/** Read the results of the document's PDF on this server, for the owner to review in the preview. */
export async function readDocumentPdf(documentId: string): Promise<ReadPdfResult> {
  if (!isUuid(documentId)) return { ok: false, error: x.saveErrors.documentNotFound };
  const { supabase, pet } = await getCurrentPet();
  if (!pet) return { ok: false, error: pdfErrorMessage("unreadable") };

  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("id, storage_path, mime_type")
    .eq("id", documentId)
    .eq("pet_id", pet.id)
    .maybeSingle();
  if (docError) {
    console.error("Failed to load document for PDF reading", documentId, errorSummary(docError));
    return { ok: false, error: pdfErrorMessage("unreadable") };
  }
  if (!doc) return { ok: false, error: x.saveErrors.documentNotFound };
  if (doc.mime_type !== "application/pdf") return { ok: false, error: pdfErrorMessage("notPdf") };

  const { data: file, error: downloadError } = await supabase.storage.from("documents").download(doc.storage_path);
  if (downloadError || !file) {
    console.error("Failed to download document for PDF reading", documentId, errorSummary(downloadError));
    return { ok: false, error: pdfErrorMessage("unreadable") };
  }
  // Checked again on the bytes; this avoids buffering a file that is already known to be too large.
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: pdfErrorMessage("tooLarge") };
  const report = await readReportFromPdf(new Uint8Array(await file.arrayBuffer()), pet.species);
  return report.ok ? report : { ok: false, error: pdfErrorMessage(report.error) };
}
