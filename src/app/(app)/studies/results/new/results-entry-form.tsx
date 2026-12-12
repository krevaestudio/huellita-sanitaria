"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { computeFlag } from "@/lib/studies/flags";
import { analyteCode } from "@/lib/studies/normalize";
import { PANELS } from "@/lib/studies/panels";
import { MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { parseDecimal, parseResultValue } from "@/lib/studies/values";
import { MessageText, useTransientMessage } from "../../../medications/use-transient-message";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "../../../styles";
import { createResults } from "../../actions";
import type { DocumentOption } from "../../data";
import { documentOptionLabel } from "../../fields";
import { FlagBadge } from "../../flag-badge";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;
const e = s.entry;
const hintClass = "font-normal text-muted";

type Row = {
  key: number;
  analyte: string;
  code: string;
  codeEdited: boolean;
  value: string;
  unit: string;
  refLow: string;
  refHigh: string;
  refText: string;
  method: string;
  manualFlag: string;
};

let nextKey = 0;
const emptyRow = (): Row => ({
  key: nextKey++,
  analyte: "",
  code: "",
  codeEdited: false,
  value: "",
  unit: "",
  refLow: "",
  refHigh: "",
  refText: "",
  method: "",
  manualFlag: "",
});
const INITIAL_ROWS = 1;
const initialRows = () => Array.from({ length: INITIAL_ROWS }, emptyRow);

function previewFlag(row: Row) {
  const value = parseResultValue(row.value);
  if (!value) return null;
  return computeFlag(
    { ...value, ref_low: parseDecimal(row.refLow), ref_high: parseDecimal(row.refHigh), ref_text: row.refText.trim() || null },
    row.manualFlag,
  );
}

type Props = { documents: readonly DocumentOption[]; defaultDocumentId: string; defaultSampledOn: string };

export function ResultsEntryForm({ documents, defaultDocumentId, defaultSampledOn }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useTransientMessage();
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [panel, setPanel] = useState("");

  function update(key: number, patch: Partial<Row>) {
    setRows((current) =>
      current.map((row) => {
        if (row.key !== key) return row;
        const next = { ...row, ...patch };
        // The code follows the analyte name (and panel) until the user edits it by hand.
        if (patch.analyte !== undefined && !next.codeEdited) next.code = analyteCode(next.analyte, panel);
        return next;
      }),
    );
  }

  function changePanel(next: string) {
    setPanel(next);
    // Urine values get their own codes, so derived codes follow the panel too.
    setRows((current) => current.map((row) => (row.codeEdited ? row : { ...row, code: analyteCode(row.analyte, next) })));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await createResults(data);
        if (!result.ok) {
          setMessage({ tone: "error", text: result.error });
          return;
        }
        // The route stays mounted after navigating away, so reset explicitly.
        form.reset();
        setRows(initialRows());
        setPanel("");
        if (result.redirectTo) router.push(result.redirectTo);
        else setMessage(result.message ? { tone: "status", text: result.message } : null);
      } catch (unexpected) {
        console.error("Unexpected results form error", errorSummary(unexpected));
        setMessage({ tone: "error", text: s.errors.saveFailed });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
        <label className={labelClass}>
          {e.document}
          <select name="document_id" required defaultValue={defaultDocumentId} className={inputClass}>
            <option value="" disabled>
              {e.chooseDocument}
            </option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {documentOptionLabel(doc)}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={labelClass}>
            {e.sampledOn}
            <input name="sampled_on" type="date" required defaultValue={defaultSampledOn} className={inputClass} />
          </label>
          <label className={labelClass}>
            {e.lab}
            <input name="lab" type="text" maxLength={MAX_RESULT_TEXT} className={inputClass} />
          </label>
          <label className={labelClass}>
            {e.panel}
            <select name="panel" value={panel} onChange={(event) => changePanel(event.target.value)} className={inputClass}>
              <option value="">{e.choosePanel}</option>
              {PANELS.map((panel) => (
                <option key={panel} value={panel}>
                  {s.panels[panel]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <h2 className="border-t border-border pt-4 font-medium text-foreground">{e.rowsTitle}</h2>
        <p className="text-sm text-muted">{e.valueHint}</p>
        <ol className="flex flex-col gap-3">
          {rows.map((row, index) => (
            <ResultRowFields
              key={row.key}
              row={row}
              number={index + 1}
              canRemove={rows.length > 1}
              onChange={(patch) => update(row.key, patch)}
              onRemove={() => setRows((current) => current.filter((item) => item.key !== row.key))}
            />
          ))}
        </ol>
        <button type="button" onClick={() => setRows((current) => [...current, emptyRow()])} className={secondaryButtonClass}>
          {e.addRow}
        </button>
      </fieldset>
      {/* Stays reachable while scrolling through long result lists on phones. */}
      <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-col gap-2 rounded-b-xl border-t border-border bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <MessageText message={message} />
        <button type="submit" disabled={pending} aria-busy={pending} className={`${primaryButtonClass} min-h-11`}>
          {pending ? s.saving : e.save}
        </button>
      </div>
    </form>
  );
}

type RowProps = {
  row: Row;
  number: number;
  canRemove: boolean;
  onChange: (patch: Partial<Row>) => void;
  onRemove: () => void;
};

function ResultRowFields({ row, number, canRemove, onChange, onRemove }: RowProps) {
  const qualitative = parseResultValue(row.value)?.value_text != null;
  const flag = previewFlag(row);
  const input = (name: string, field: keyof Row, label: string, extra: Record<string, string> = {}) => (
    <label className={labelClass}>
      {label}
      <input
        name={name}
        type="text"
        autoComplete="off"
        maxLength={MAX_RESULT_TEXT}
        value={String(row[field])}
        onChange={(event) => onChange({ [field]: event.target.value })}
        className={inputClass}
        {...extra}
      />
    </label>
  );

  return (
    <li className="space-y-3 rounded-lg border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted">{fill(e.row, { n: number })}</span>
        <span className="flex items-center gap-2 text-sm text-muted">
          {e.computedFlag} <FlagBadge flag={flag} />
        </span>
      </div>
      {input("analyte", "analyte", e.analyte, { placeholder: e.analyteHint })}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {input("value", "value", e.value, { inputMode: "text" })}
        {input("unit", "unit", e.unit)}
        {input("ref_low", "refLow", e.refLow, { inputMode: "decimal" })}
        {input("ref_high", "refHigh", e.refHigh, { inputMode: "decimal" })}
      </div>
      <label className={labelClass}>
        {e.interpretation}
        {/* Always submitted (a disabled control is not), so row columns stay aligned. */}
        <input type="hidden" name="manual_flag" value={qualitative ? row.manualFlag : ""} />
        <select
          value={qualitative ? row.manualFlag : ""}
          disabled={!qualitative}
          onChange={(event) => onChange({ manualFlag: event.target.value })}
          className={inputClass}
        >
          <option value="">{e.interpretationNone}</option>
          <option value="normal">{s.flags.normal}</option>
          <option value="abnormal">{s.flags.abnormal}</option>
        </select>
      </label>
      {/* Secondary fields stay in the DOM (and are submitted) while folded; none of them is disabled. */}
      <details className="rounded-lg border border-border">
        <summary className="min-h-11 cursor-pointer rounded-lg p-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          {e.moreFields}
        </summary>
        <div className="grid gap-3 px-3 pb-3 sm:grid-cols-3">
          <label className={labelClass}>
            {e.code}
            <input
              name="analyte_code"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={100}
              value={row.code}
              onChange={(event) => onChange({ code: event.target.value, codeEdited: event.target.value !== "" })}
              className={inputClass}
            />
            <span className={hintClass}>{e.codeHint}</span>
          </label>
          {input("ref_text", "refText", e.refText, { placeholder: e.refTextHint })}
          {input("method", "method", e.method)}
        </div>
      </details>
      {canRemove && (
        <button type="button" onClick={onRemove} className="-mx-2 inline-flex min-h-11 items-center px-2 text-sm text-danger hover:underline">
          {fill(e.removeRow, { n: number })}
        </button>
      )}
    </li>
  );
}
