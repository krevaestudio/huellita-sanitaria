import { t } from "@/lib/i18n";
import { kindLabel } from "@/lib/documents/kinds";
import { DOCUMENT_KINDS, MAX_TITLE_LENGTH, type DocumentMetadata } from "@/lib/documents/metadata";
import { field, fieldRowClass, inputClass } from "../styles";

/** Editable document fields shared by the upload and edit forms. */
export function MetadataFields({ defaults }: { defaults?: Partial<DocumentMetadata> }) {
  return (
    <>
      <label className={field("medium")}>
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
      <div className={fieldRowClass}>
        <label className={field("select")}>
          {t.documents.fields.date}
          <input
            name="document_date"
            type="date"
            defaultValue={defaults?.document_date ?? ""}
            className={inputClass}
          />
        </label>
        <label className={field("medium")}>
          {t.documents.fields.issuer}
          <input
            name="issuer"
            type="text"
            defaultValue={defaults?.issuer ?? ""}
            placeholder={t.documents.fields.issuerHint}
            className={inputClass}
          />
        </label>
      </div>
      <label className={field("full")}>
        {t.documents.fields.notes}
        <textarea name="notes" rows={3} defaultValue={defaults?.notes ?? ""} className={inputClass} />
      </label>
    </>
  );
}
