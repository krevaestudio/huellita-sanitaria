import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/medications/dates";
import { MAX_ORDER_TEXT } from "@/lib/studies/orders";
import { field, fieldSpanFullClass, fieldSpanTwoClass, hintClass as hintTextClass, inputClass } from "../styles";
import { FieldGrid } from "../ui/field-grid";
import type { DocumentOption } from "./data";

const f = t.studies.orderFields;
const hintClass = hintTextClass;

export function documentOptionLabel(doc: Pick<DocumentOption, "title" | "document_date">): string {
  return doc.document_date ? `${doc.title} (${formatDate(doc.document_date)})` : doc.title;
}

export function DocumentSelect({
  name,
  label,
  documents,
  defaultValue = "",
}: {
  name: string;
  label: string;
  documents: readonly DocumentOption[];
  defaultValue?: string;
}) {
  return (
    <label className={field("full")}>
      {label}
      <select name={name} defaultValue={defaultValue} className={inputClass}>
        <option value="">{f.noDocument}</option>
        {documents.map((doc) => (
          <option key={doc.id} value={doc.id}>
            {documentOptionLabel(doc)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function OrderFields({ documents }: { documents: readonly DocumentOption[] }) {
  return (
    <FieldGrid>
      <label className={`${field("full")} ${fieldSpanTwoClass}`}>
        {f.title}
        <input name="title" type="text" required maxLength={MAX_ORDER_TEXT} placeholder={f.titleHint} className={inputClass} />
      </label>
      <label className={field("full")}>
        {f.requestedBy}
        <input name="requested_by" type="text" maxLength={MAX_ORDER_TEXT} className={inputClass} />
      </label>
      {/* On three columns the list of studies is two rows tall, with both dates beside it. */}
      <label className={`${field("full")} ${fieldSpanFullClass} ${fieldSpanTwoClass} @3xl:row-span-2`}>
        {f.studies}
        <textarea name="studies" rows={4} className={inputClass} />
        <span className={hintClass}>{f.studiesHint}</span>
      </label>
      <label className={field("full")}>
        {f.requestedOn}
        <input name="requested_on" type="date" className={inputClass} />
      </label>
      <label className={field("full")}>
        {f.validFrom}
        <input name="valid_from" type="date" className={inputClass} />
      </label>
      <label className={`${field("full")} ${fieldSpanTwoClass}`}>
        {f.instructions}
        <textarea name="instructions" rows={2} placeholder={f.instructionsHint} className={inputClass} />
      </label>
      <DocumentSelect name="request_document_id" label={f.requestDocument} documents={documents} />
    </FieldGrid>
  );
}
