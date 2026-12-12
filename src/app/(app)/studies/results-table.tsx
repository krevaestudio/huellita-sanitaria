import Link from "next/link";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/medications/dates";
import { isOutOfRange } from "@/lib/studies/flags";
import { formatReference, formatValue } from "@/lib/studies/format";
import type { LabResult } from "./data";
import { DeleteResultButton } from "./delete-result-button";
import { flagAccentClass, FlagBadge, flagValueClass } from "./flag-badge";

const c = t.studies.columns;
const linkClass = "min-w-0 font-medium [overflow-wrap:anywhere] text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring";
const cellClass = "px-3 py-2 align-top";
const actionLinkClass = "inline-flex min-h-11 items-center px-2 text-accent hover:underline";

/**
 * - `latest`: analyte, result, reference, flag (analyte links to its history).
 * - `history`: date, result, reference, flag, lab, source document.
 * - `document`: like `latest`, plus edit/delete actions.
 */
type Variant = "latest" | "history" | "document";

/** History page of an analyte, or null when the result has no normalized code. */
export function analyteHref(row: Pick<LabResult, "analyte_code">): string | null {
  return row.analyte_code ? `/studies/analytes/${encodeURIComponent(row.analyte_code)}` : null;
}

export function AnalyteLink({ row }: { row: Pick<LabResult, "analyte" | "analyte_code"> }) {
  const href = analyteHref(row);
  if (!href) return <span className="min-w-0 font-medium [overflow-wrap:anywhere] text-foreground">{row.analyte}</span>;
  return (
    <Link href={href} className={linkClass}>
      {row.analyte}
    </Link>
  );
}

/** A table from `md` up; a card list on phones so nothing scrolls sideways. */
export function ResultsTable({ rows, variant }: { rows: readonly LabResult[]; variant: Variant }) {
  return (
    <div className="min-w-0">
      <ResultsCards rows={rows} variant={variant} />
      <ResultsGrid rows={rows} variant={variant} />
    </div>
  );
}

function DocumentLink({ documentId }: { documentId: string | null }) {
  if (!documentId) return <>—</>;
  return (
    <Link href={`/documents/${documentId}`} className="text-accent hover:underline">
      {t.studies.viewDocument}
    </Link>
  );
}

function ResultActions({ id }: { id: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Link href={`/studies/results/${id}/edit`} className={actionLinkClass}>
        {t.studies.editResult}
      </Link>
      <DeleteResultButton id={id} />
    </div>
  );
}

function ResultsCards({ rows, variant }: { rows: readonly LabResult[]; variant: Variant }) {
  const history = variant === "history";
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border md:hidden">
      {rows.map((row) => (
        <li
          key={row.id}
          className={`space-y-1 p-3 text-sm ${flagAccentClass(row.flag)} ${isOutOfRange(row.flag) ? "bg-surface-muted" : "bg-surface"}`}
        >
          <div className="flex items-start justify-between gap-2">
            {history ? <span className="font-medium text-foreground">{formatDate(row.sampled_on)}</span> : <AnalyteLink row={row} />}
            <FlagBadge flag={row.flag} />
          </div>
          <p className={`text-base ${flagValueClass(row.flag)}`}>{formatValue(row)}</p>
          <p className="text-muted">
            {c.reference}: {formatReference(row)}
          </p>
          {history && (
            <p className="text-muted">
              {c.lab}: {row.lab ?? "—"}
            </p>
          )}
          {history && row.document_id && (
            <Link href={`/documents/${row.document_id}`} className={`-mx-2 ${actionLinkClass}`}>
              {t.studies.viewDocument}
            </Link>
          )}
          {variant === "document" && (
            <div className="-mx-2">
              <ResultActions id={row.id} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function ResultsGrid({ rows, variant }: { rows: readonly LabResult[]; variant: Variant }) {
  const history = variant === "history";
  return (
    <div className="hidden max-w-full overflow-x-auto rounded-lg border border-border md:block">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead className="border-b border-border bg-surface-muted text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">{history ? c.date : c.analyte}</th>
            <th scope="col" className="px-3 py-2 font-medium">{c.value}</th>
            <th scope="col" className="px-3 py-2 font-medium">{c.reference}</th>
            <th scope="col" className="px-3 py-2 font-medium">{c.flag}</th>
            {history && <th scope="col" className="px-3 py-2 font-medium">{c.lab}</th>}
            {history && <th scope="col" className="px-3 py-2 font-medium">{c.document}</th>}
            {variant === "document" && <th scope="col" className="px-3 py-2 font-medium">{c.actions}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-surface">
          {rows.map((row) => (
            <tr key={row.id} className={isOutOfRange(row.flag) ? "bg-surface-muted" : undefined}>
              <td className={`${cellClass} ${flagAccentClass(row.flag)}`}>
                {history ? <span className="whitespace-nowrap text-foreground">{formatDate(row.sampled_on)}</span> : <AnalyteLink row={row} />}
              </td>
              <td className={`${cellClass} ${flagValueClass(row.flag)}`}>{formatValue(row)}</td>
              <td className={`${cellClass} text-muted`}>{formatReference(row)}</td>
              <td className={cellClass}>
                <FlagBadge flag={row.flag} />
              </td>
              {history && <td className={`${cellClass} text-muted`}>{row.lab ?? "—"}</td>}
              {history && (
                <td className={cellClass}>
                  <DocumentLink documentId={row.document_id} />
                </td>
              )}
              {variant === "document" && (
                <td className={cellClass}>
                  <ResultActions id={row.id} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
