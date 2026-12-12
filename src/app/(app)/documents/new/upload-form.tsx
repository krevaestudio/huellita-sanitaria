"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { t } from "@/lib/i18n";
import { parseMetadata } from "@/lib/documents/metadata";
import { buildStoragePath, titleFromFilename } from "@/lib/documents/sanitize";
import { FILE_ACCEPT, validateFile } from "@/lib/documents/validation";
import { createClient } from "@/lib/supabase/client";
import { MetadataFields } from "../metadata-fields";
import { inputClass, labelClass, primaryButtonClass } from "../../styles";
import { errorSummary } from "@/lib/security/log";

const BUCKET = "documents";

export function UploadForm({ petId }: { petId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    const check = validateFile(file);
    if (!check.ok) setError(t.documents.errors[check.error]);
    // Prefill the title from the filename unless the user already typed one.
    const title = event.target.form?.elements.namedItem("title");
    if (title instanceof HTMLInputElement && !title.value.trim()) {
      title.value = titleFromFilename(file.name);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = event.currentTarget;
    const data = new FormData(form);

    const file = data.get("file");
    if (!(file instanceof File) || file.name === "") return setError(t.documents.errors.fileRequired);
    const check = validateFile(file);
    if (!check.ok) return setError(t.documents.errors[check.error]);
    const metadata = parseMetadata(data);
    if (!metadata.ok) return setError(t.documents.errors[metadata.error]);

    setPending(true);
    const supabase = createClient();
    // Upload straight from the browser: server actions have small body limits.
    const storagePath = buildStoragePath(petId, crypto.randomUUID(), file.name);
    try {
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, file, { contentType: check.mimeType, upsert: false });
      if (uploadError) {
        console.error("Document upload failed", errorSummary(uploadError));
        setError(t.documents.errors.uploadFailed);
        setPending(false);
        return;
      }

      const { data: row, error: insertError } = await supabase
        .from("documents")
        .insert({ ...metadata.value, pet_id: petId, storage_path: storagePath, mime_type: check.mimeType })
        .select("id")
        .single();
      if (insertError) {
        console.error("Document row insert failed", errorSummary(insertError));
        // Roll back so no orphan file is left in storage.
        const { error: removeError } = await supabase.storage.from(BUCKET).remove([storagePath]);
        if (removeError) console.error("Rollback failed; orphan object for pet", petId, errorSummary(removeError));
        setError(t.documents.errors.saveFailed);
        setPending(false);
        return;
      }

      // With cacheComponents, Next keeps this route mounted (hidden) after navigating away,
      // so state must be reset explicitly or the next visit shows the previous upload.
      form.reset();
      setPending(false);
      router.push(`/documents/${row.id}`);
    } catch (unexpected) {
      console.error("Unexpected upload error", errorSummary(unexpected));
      setError(t.documents.errors.uploadFailed);
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4">
      <fieldset disabled={pending} className="flex flex-col gap-4">
        <label className={labelClass}>
          {t.documents.fields.file}
          <input
            name="file"
            type="file"
            required
            accept={FILE_ACCEPT}
            onChange={handleFileChange}
            className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1 file:text-foreground`}
          />
          <span className="font-normal text-muted">{t.documents.fields.fileHint}</span>
        </label>
        <MetadataFields />
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} aria-busy={pending} className={primaryButtonClass}>
        {pending ? t.documents.uploading : t.documents.submitUpload}
      </button>
    </form>
  );
}
