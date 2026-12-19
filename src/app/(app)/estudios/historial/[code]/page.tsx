import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { fill } from "@/lib/medications/text";
import { getCurrentPet } from "@/lib/pet";
import { fetchAllRows } from "@/lib/supabase/all-rows";
import { PetUnavailable } from "../../../pet-status";
import { backLinkClass, pageClass } from "../../../styles";
import { RESULT_COLUMNS } from "../../data";
import { previousResults } from "@/lib/studies/compare";
import { ResultsTable } from "../../results-table";
import { errorSummary } from "@/lib/security/log";

const s = t.studies;
const CODE_RE = /^[a-z0-9_]{1,100}$/;

export default function AnalytePage({ params }: PageProps<"/estudios/historial/[code]">) {
  return (
    <section className={pageClass}>
      <Link href="/estudios" className={backLinkClass}>
        ← {s.back}
      </Link>
      <Suspense fallback={<p className="text-muted">{s.loading}</p>}>
        <AnalyteHistory params={params} />
      </Suspense>
    </section>
  );
}

async function AnalyteHistory({ params }: Pick<PageProps<"/estudios/historial/[code]">, "params">) {
  const { code } = await params;
  if (!CODE_RE.test(code)) notFound();

  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;

  const { data: rows, error } = await fetchAllRows((from, to) =>
    supabase
      .from("lab_results")
      .select(RESULT_COLUMNS, { count: "exact" })
      .eq("pet_id", pet.id)
      .eq("analyte_code", code)
      .order("sampled_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  if (error) {
    console.error("Failed to load analyte history", code, errorSummary(error));
    return (
      <p role="alert" className="text-danger">
        {s.loadError}
      </p>
    );
  }

  const name = rows[0]?.analyte ?? code;
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold break-words text-foreground">{fill(s.historyTitle, { name })}</h1>
        <p className="text-sm text-muted">{fill(s.historyCode, { code })}</p>
      </header>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">{s.historyEmpty}</p>
      ) : (
        <div className="rounded-xl border border-border bg-surface p-4">
          <ResultsTable rows={rows} variant="history" previous={previousResults(rows, rows)} />
        </div>
      )}
    </div>
  );
}
