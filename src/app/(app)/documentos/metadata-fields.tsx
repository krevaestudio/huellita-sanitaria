import { t } from "@/lib/i18n";
import { kindLabel } from "@/lib/documents/kinds";
import { DOCUMENT_KINDS, MAX_TITLE_LENGTH, type DocumentMetadata } from "@/lib/documents/metadata";
import type { ReactNode } from "react";
import { field, fieldSpanFullClass, fieldSpanTwoClass, inputClass } from "../styles";
import { FieldGrid } from "../ui/field-grid";

/** Editable document fields shared by the upload and edit forms; `file` is the upload's file field, laid out first. */
export function MetadataFields({ defaults, file }: { defaults?: Partial<DocumentMetadata>; file?: ReactNode }) {
  return (
    <FieldGrid>
      {file}
      <label className={field("full")}>
        {t.documents.fields.kind}
        <select name="kind" defaultValue={defaults?.kind ?? "other"} required className={inputClass}>
          {DOCUMENT_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {kindLabel(kind)}
            </option>
          ))}
        </select>
      </label>
      <label className={field("full")}>
        {t.documents.fields.title}
        <input
          name="title"
          type="text"
          required
          maxLength={MAX_TITLE_LENGTH}
          defaultValue={defaults?.title ?? ""}
          className={inputClass}
        />
      </label>
      <label className={field("full")}>
        {t.documents.fields.date}
        <input
          name="document_date"
          type="date"
          defaultValue={defaults?.document_date ?? ""}
          className={inputClass}
        />
      </label>
      <label className={field("full")}>
        {t.documents.fields.issuer}
        <input
          name="issuer"
          type="text"
          defaultValue={defaults?.issuer ?? ""}
          placeholder={t.documents.fields.issuerHint}
          className={inputClass}
        />
      </label>
      {/* With the file there are six cells and the notes close the second row; without it they fill the issuer's row. */}
      <label className={file ? field("full") : `${field("full")} ${fieldSpanFullClass} ${fieldSpanTwoClass}`}>
        {t.documents.fields.notes}
        <textarea name="notes" rows={3} defaultValue={defaults?.notes ?? ""} className={inputClass} />
      </label>
    </FieldGrid>
  );
}
