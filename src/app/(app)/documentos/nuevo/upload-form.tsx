"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { t } from "@/lib/i18n";
import { parseMetadata } from "@/lib/documents/metadata";
import { buildStoragePath, titleFromFilename } from "@/lib/documents/sanitize";
import { FILE_ACCEPT, validateFile } from "@/lib/documents/validation";
import { isOrganizationStorageError } from "@/lib/organizations/upload-error";
import { createClient } from "@/lib/supabase/client";
import { createDocument } from "../actions";
import { MetadataFields } from "../metadata-fields";
import { field, formColumnClass, hintClass, inputClass, submitButtonClass } from "../../styles";
import { FormActions } from "../../ui/form-actions";
import { Section } from "../../ui/section";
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
        // A full organization quota is raised by the database trigger (0017); say so plainly.
        setError(isOrganizationStorageError(uploadError) ? t.documents.errors.organizationStorageFull : t.documents.errors.uploadFailed);
        setPending(false);
        return;
      }

      // The server checks the file signature and creates the row (or deletes the object).
      // Metadata only: the file itself must not go through the server function (body limit).
      // `data` was read before submitting: the fieldset is disabled now, and disabled
      // controls are left out of a FormData built from the form.
      data.delete("file");
      const result = await createDocument(petId, storagePath, check.mimeType, data);
      if (!result.ok) {
        setError(result.error);
        setPending(false);
        return;
      }

      // With cacheComponents, Next keeps this route mounted (hidden) after navigating away,
      // so state must be reset explicitly or the next visit shows the previous upload.
      form.reset();
      setPending(false);
      router.push(`/documentos/${result.id}`);
    } catch (unexpected) {
      console.error("Unexpected upload error", errorSummary(unexpected));
      setError(t.documents.errors.uploadFailed);
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={formColumnClass}>
      <fieldset disabled={pending} className="min-w-0">
        <Section>
          <MetadataFields
            file={
              <label className={field("full")}>
                {t.documents.fields.file}
                <input
                  name="file"
                  type="file"
                  required
                  accept={FILE_ACCEPT}
                  onChange={handleFileChange}
                  className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-surface-muted file:px-3 file:py-1 file:text-foreground`}
                />
                <span className={hintClass}>{t.documents.fields.fileHint}</span>
              </label>
            }
          />
        </Section>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <FormActions>
        <button type="submit" disabled={pending} aria-busy={pending} className={submitButtonClass}>
          {pending ? t.documents.uploading : t.documents.submitUpload}
        </button>
      </FormActions>
    </form>
  );
}
