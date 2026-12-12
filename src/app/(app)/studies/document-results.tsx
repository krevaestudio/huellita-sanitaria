import Link from "next/link";
import { t } from "@/lib/i18n";
import type { PetContext } from "@/lib/pet";
import { secondaryButtonClass } from "../styles";
import { RESULT_COLUMNS } from "./data";
import { ResultsTable } from "./results-table";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;

/** Lab results entered from one document, with a link to add more for lab reports. */
export async function DocumentResults({
  supabase,
  documentId,
  isLabResult,
}: {
  supabase: PetContext["supabase"];
  documentId: string;
  isLabResult: boolean;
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

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium text-foreground">{s.documentResults}</h2>
        {isLabResult && (
          <Link href={`/studies/results/new?document=${documentId}`} className={secondaryButtonClass}>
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
        <ResultsTable rows={rows} variant="document" />
      )}
    </section>
  );
}
