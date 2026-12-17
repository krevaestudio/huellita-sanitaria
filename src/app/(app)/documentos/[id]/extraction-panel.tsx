"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { t } from "@/lib/i18n";
import { parseConfirmedExtraction } from "@/lib/extraction/confirm";
import { confirmErrorMessage, extractionErrorMessage, warningMessage } from "@/lib/extraction/messages";
import { parseExtraction, type ExtractionWarning } from "@/lib/extraction/parse";
import { buildLabRow, type DraftRow } from "@/lib/extraction/rows";
import { fill } from "@/lib/medications/text";
import { PANELS } from "@/lib/studies/panels";
import { MAX_RESULT_TEXT } from "@/lib/studies/results-form";
import { MessageText, useTransientMessage } from "../../medicacion/use-transient-message";
import { FlagBadge } from "../../estudios/flag-badge";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from "../../styles";
import { readDocumentPdf, saveExtractedResults } from "./extraction-actions";
import { errorSummary } from "@/lib/security/log";

const x = t.extraction;
const s = t.studies;
const e = s.entry;

type Row = DraftRow & { key: number };
type Draft = { sampledOn: string; lab: string; rows: Row[] };

let nextKey = 0;
// Desktop "table": analyte, value, unit, reference, panel, flag, remove.
const tableColumns = "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)_5.5rem_auto]";

type Props = { documentId: string; isPdf: boolean; prompt: string; documentDate: string | null; existingCount: number };
type Found = { sampledOn: string | null; lab: string | null; rows: DraftRow[]; warnings: ExtractionWarning[] };

export function ExtractionPanel({ documentId, isPdf, prompt, documentDate, existingCount }: Props) {
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const promptDetailsRef = useRef<HTMLDetailsElement>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const [answer, setAnswer] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfFound, setPdfFound] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<ExtractionWarning[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [message, setMessage] = useTransientMessage();
  const [pending, startTransition] = useTransition();

  // Routes stay mounted in a hidden <Activity>: drop one-off feedback when this one is hidden.
  useEffect(
    () => () => {
      setSaved(null);
      setCopyState("idle");
    },
    [],
  );

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyState("copied");
    } catch {
      // Clipboard API unavailable (e.g. insecure context): select the text for a manual copy.
      if (promptDetailsRef.current) promptDetailsRef.current.open = true;
      promptRef.current?.focus();
      promptRef.current?.select();
      setCopyState("manual");
    }
  }

  function review() {
    setSaved(null);
    setMessage(null);
    const parsed = parseExtraction(answer);
    if (!parsed.ok) {
      setParseError(extractionErrorMessage(parsed.error));
      setWarnings([]);
      setDraft(null);
      return;
    }
    setParseError(null);
    showFound(parsed);
  }

  function showFound(found: Found) {
    setWarnings(found.warnings);
    setDraft({
      sampledOn: found.sampledOn ?? documentDate ?? "",
      lab: found.lab ?? "",
      rows: found.rows.map((row) => ({ ...row, key: nextKey++ })),
    });
  }

  function readPdf() {
    setSaved(null);
    setMessage(null);
    setPdfError(null);
    setPdfFound(null);
    startTransition(async () => {
      try {
        const result = await readDocumentPdf(documentId);
        if (!result.ok) {
          setPdfError(result.error);
          setDraft(null);
          setWarnings([]);
          return;
        }
        showFound(result);
        setPdfFound(result.rows.length === 1 ? x.pdf.foundOne : fill(x.pdf.found, { count: result.rows.length }));
      } catch (unexpected) {
        console.error("Unexpected PDF reading error", errorSummary(unexpected));
        setPdfError(x.pdf.errors.unreadable);
      }
    });
  }

  function discard() {
    setPdfFound(null);
    setDraft(null);
    setWarnings([]);
    setMessage(null);
  }

  function updateRow(key: number, patch: Partial<DraftRow>) {
    setDraft((current) => current && { ...current, rows: current.rows.map((row) => (row.key === key ? { ...row, ...patch } : row)) });
  }

  function removeRow(key: number) {
    setDraft((current) => current && { ...current, rows: current.rows.filter((row) => row.key !== key) });
  }

  function save() {
    if (!draft) return;
    const payload = {
      sampled_on: draft.sampledOn,
      lab: draft.lab,
      rows: draft.rows.map(({ panel, analyte, value, unit, reference, method }) => ({ panel, analyte, value, unit, reference, method })),
    };
    // Same validation as the server, so mistakes show up before the round trip.
    const check = parseConfirmedExtraction(payload);
    if (!check.ok) {
      setMessage({ tone: "error", text: confirmErrorMessage(check.error, check.row) });
      return;
    }
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await saveExtractedResults(documentId, payload);
        if (!result.ok) {
          setMessage({ tone: "error", text: result.error });
          return;
        }
        setAnswer("");
        setPdfFound(null);
        setDraft(null);
        setWarnings([]);
        setSaved(result.message);
      } catch (unexpected) {
        console.error("Unexpected extraction save error", errorSummary(unexpected));
        setMessage({ tone: "error", text: s.errors.saveFailed });
      }
    });
  }

  const rowCount = draft?.rows.length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      {isPdf ? (
        <>
          <p className="text-sm text-muted">{x.pdf.intro}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={readPdf} disabled={pending} className={`${primaryButtonClass} min-h-11`}>
              {pending ? x.pdf.reading : x.pdf.read}
            </button>
            <span role="status" className="text-sm text-muted">
              {pdfFound}
            </span>
          </div>
          {pdfError && (
            <p role="alert" className="text-sm text-danger">
              {pdfError}
            </p>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">{x.pdf.imageOnly}</p>
      )}

      {/* Copy and paste to an AI assistant: for photos, scans and formats the reader does not know. */}
      <details open={!isPdf} className="rounded-lg border border-border">
        <summary className="min-h-11 cursor-pointer rounded-lg p-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">
          {x.advanced}
        </summary>
        <div className="flex flex-col gap-4 px-3 pb-3">
          <p className="text-sm text-muted">{x.intro}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={copyPrompt} className={`${primaryButtonClass} min-h-11`}>
              {x.copy}
            </button>
            <span role="status" className="text-sm text-muted">
              {copyState === "copied" ? x.copied : copyState === "manual" ? x.copyFallback : ""}
            </span>
          </div>
          <details ref={promptDetailsRef} className="rounded-lg border border-border">
            <summary className="min-h-11 cursor-pointer rounded-lg p-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">
              {x.showPrompt}
            </summary>
            <div className="px-3 pb-3">
              <textarea
                ref={promptRef}
                readOnly
                value={prompt}
                rows={10}
                aria-label={x.promptLabel}
                className={`${inputClass} font-mono text-xs sm:text-xs`}
              />
            </div>
          </details>

          <label className={labelClass}>
            {x.answerLabel}
            <textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              rows={6}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              className={`${inputClass} font-mono`}
            />
            <span className="font-normal text-muted">{x.answerHint}</span>
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={review} disabled={!answer.trim() || pending} className={`${secondaryButtonClass} min-h-11`}>
              {x.review}
            </button>
          </div>
          {parseError && (
            <p role="alert" className="text-sm text-danger">
              {parseError}
            </p>
          )}
        </div>
      </details>
      {saved && (
        <p role="status" className="flex flex-wrap items-center gap-x-3 text-sm text-foreground">
          {saved}
          <Link
            href="/estudios"
            className="inline-flex min-h-11 items-center font-medium text-accent underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {x.viewResults}
          </Link>
        </p>
      )}

      {draft && (
        <section aria-labelledby="extraction-preview" className="flex flex-col gap-4 border-t border-border pt-4">
          <div className="space-y-1">
            <h3 id="extraction-preview" className="font-medium text-foreground">
              {x.previewTitle}
            </h3>
            <p className="text-sm text-muted">{x.previewHint}</p>
          </div>

          {warnings.length > 0 && (
            <div className="rounded-lg border border-warning-border bg-warning-bg p-3 text-sm text-warning-fg">
              <p className="font-medium">{x.warningsTitle}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {warnings.map((warning, index) => (
                  <li key={index}>{warningMessage(warning)}</li>
                ))}
              </ul>
            </div>
          )}

          <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                {e.sampledOn}
                <input
                  type="date"
                  required
                  value={draft.sampledOn}
                  onChange={(event) => setDraft({ ...draft, sampledOn: event.target.value })}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                {e.lab}
                <input
                  type="text"
                  maxLength={MAX_RESULT_TEXT}
                  value={draft.lab}
                  onChange={(event) => setDraft({ ...draft, lab: event.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            {rowCount === 0 ? (
              <p className="text-sm text-muted">{x.noRows}</p>
            ) : (
              <div className="min-w-0">
                <div aria-hidden="true" className={`hidden gap-2 px-2 pb-1 text-xs font-medium text-muted md:grid ${tableColumns}`}>
                  <span>{e.analyte}</span>
                  <span>{e.value}</span>
                  <span>{e.unit}</span>
                  <span>{x.reference}</span>
                  <span>{e.panel}</span>
                  <span>{s.columns.flag}</span>
                  <span />
                </div>
                <ol className="flex flex-col gap-3 md:gap-0">
                  {draft.rows.map((row, index) => (
                    <PreviewRow
                      key={row.key}
                      row={row}
                      number={index + 1}
                      onChange={(patch) => updateRow(row.key, patch)}
                      onRemove={() => removeRow(row.key)}
                    />
                  ))}
                </ol>
              </div>
            )}

            {existingCount > 0 && (
              <p className="rounded-lg border border-warning-border bg-warning-bg p-3 text-sm text-warning-fg">
                {fill(x.existing, { count: existingCount })}
              </p>
            )}
          </fieldset>

          {/* Stays reachable while scrolling through long result lists on phones. */}
          <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-col gap-2 rounded-b-xl border-t border-border bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <MessageText message={message} />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={save}
                disabled={pending || rowCount === 0}
                aria-busy={pending}
                className={`${primaryButtonClass} min-h-11 flex-1`}
              >
                {pending ? s.saving : rowCount === 1 ? x.saveOne : fill(x.save, { count: rowCount })}
              </button>
              <button type="button" onClick={discard} disabled={pending} className={`${secondaryButtonClass} min-h-11`}>
                {x.discard}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

type RowProps = { row: Row; number: number; onChange: (patch: Partial<DraftRow>) => void; onRemove: () => void };

function PreviewRow({ row, number, onChange, onRemove }: RowProps) {
  const built = buildLabRow(row);
  const status = built.ok ? (
    <FlagBadge flag={built.value.flag} />
  ) : (
    <span className="text-xs text-danger">{confirmErrorMessage(built.error)}</span>
  );
  const field = (name: "analyte" | "value" | "unit" | "reference", label: string, wide = false) => (
    <label className={`${labelClass} ${wide ? "col-span-2 md:col-span-1" : ""}`}>
      <span className="md:sr-only">{label}</span>
      <input
        type="text"
        autoComplete="off"
        maxLength={MAX_RESULT_TEXT}
        value={row[name]}
        onChange={(event) => onChange({ [name]: event.target.value })}
        className={inputClass}
      />
    </label>
  );

  return (
    <li
      aria-label={fill(x.row, { n: number })}
      className={`grid grid-cols-2 gap-3 rounded-lg border border-border p-3 md:items-center md:gap-2 md:rounded-none md:border-0 md:border-b md:px-2 md:py-2 ${tableColumns}`}
    >
      <div className="col-span-2 flex items-center justify-between gap-2 md:hidden">
        <span className="text-sm font-medium text-muted">{fill(x.row, { n: number })}</span>
        {status}
      </div>
      {field("analyte", e.analyte, true)}
      {field("value", e.value)}
      {field("unit", e.unit)}
      {field("reference", x.reference)}
      <label className={labelClass}>
        <span className="md:sr-only">{e.panel}</span>
        <select value={row.panel} onChange={(event) => onChange({ panel: event.target.value as DraftRow["panel"] })} className={inputClass}>
          {PANELS.map((panel) => (
            <option key={panel} value={panel}>
              {s.panels[panel]}
            </option>
          ))}
        </select>
      </label>
      <div className="hidden md:block">{status}</div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={fill(x.removeRow, { n: number })}
        className="col-span-2 -mx-2 inline-flex min-h-11 items-center px-2 text-sm text-danger hover:underline focus-visible:outline-2 focus-visible:outline-ring md:col-span-1 md:mx-0"
      >
        {x.remove}
      </button>
    </li>
  );
}
