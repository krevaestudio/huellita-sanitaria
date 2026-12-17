import Link from "next/link";
import { t } from "@/lib/i18n";
import type { PetContext } from "@/lib/pet";
import { secondaryButtonClass } from "../styles";
import { RESULT_COLUMNS, type LabResult } from "./data";
import { previousResults } from "@/lib/studies/compare";
import { ResultsTable } from "./results-table";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;

/** Lab results entered from one document, with a link to add more for lab reports. */
export async function DocumentResults({
  supabase,
  petId,
  documentId,
  isLabResult,
  readOnly,
}: {
  supabase: PetContext["supabase"];
  petId: string;
  documentId: string;
  isLabResult: boolean;
  readOnly: boolean;
}) {
  const { data: rows, error } = await supabase
    .from("lab_results")
    .select(RESULT_COLUMNS)
    .eq("document_id", documentId)
    .order("sampled_on", { ascending: false })
    .order("panel", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: true });
  if (error) console.error("Failed to load document results", documentId, errorSummary(error));
  if (!isLabResult && !error && rows.length === 0) return null;
  const previous = rows && rows.length > 0 ? await loadPrevious(supabase, petId, rows) : undefined;

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium text-foreground">{s.documentResults}</h2>
        {isLabResult && !readOnly && (
          <Link href={`/estudios/resultados/nuevo?document=${documentId}`} className={secondaryButtonClass}>
            {s.addResults}
          </Link>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {s.loadError}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">{s.documentResultsEmpty}</p>
      ) : (
        <ResultsTable rows={rows} variant={readOnly ? "latest" : "document"} previous={previous} />
      )}
    </section>
  );
}

/** Earlier results of the same analytes of this pet; without them the table just omits the comparison. */
async function loadPrevious(supabase: PetContext["supabase"], petId: string, rows: LabResult[]) {
  const codes = [...new Set(rows.flatMap((row) => (row.analyte_code ? [row.analyte_code] : [])))];
  if (codes.length === 0) return undefined;
  const { data: history, error } = await supabase
    .from("lab_results")
    .select(RESULT_COLUMNS)
    .eq("pet_id", petId)
    .in("analyte_code", codes);
  if (error) {
    console.error("Failed to load earlier results", errorSummary(error));
    return undefined;
  }
  return previousResults(rows, history);
}
