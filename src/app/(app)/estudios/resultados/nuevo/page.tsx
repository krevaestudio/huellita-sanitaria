import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable, ReadOnlyNotice } from "../../../pet-status";
import { backLinkClass, primaryButtonClass } from "../../../styles";
import { loadDocumentOptions } from "../../data";
import { ResultsEntryForm } from "./results-entry-form";

const s = t.studies;

export default function NewResultsPage({ searchParams }: PageProps<"/estudios/resultados/nuevo">) {
  return (
    <section className="space-y-4">
      <Link href="/estudios" className={backLinkClass}>
        ← {s.back}
      </Link>
      <h1 className="text-2xl font-semibold text-foreground">{s.entry.title}</h1>
      <Suspense fallback={<p className="text-muted">{s.loading}</p>}>
        <NewResults searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function NewResults({ searchParams }: Pick<PageProps<"/estudios/resultados/nuevo">, "searchParams">) {
  const { document } = await searchParams;
  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;
  if (pet.readOnly) return <ReadOnlyNotice />;

  const documents = await loadDocumentOptions(supabase, pet.id);
  if (!documents) {
    return (
      <p role="alert" className="text-danger">
        {s.loadError}
      </p>
    );
  }

  const labDocuments = documents.filter((doc) => doc.kind === "lab_result");
  if (labDocuments.length === 0) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <p className="text-muted">{s.entry.noLabDocuments}</p>
        <Link href="/documentos/nuevo" className={primaryButtonClass}>
          {s.entry.uploadDocument}
        </Link>
      </div>
    );
  }

  const selected = typeof document === "string" && isUuid(document) ? labDocuments.find((doc) => doc.id === document) : undefined;
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      {/* Remount when the preselected document changes: the route stays mounted between visits. */}
      <ResultsEntryForm
        key={selected?.id ?? "none"}
        documents={labDocuments}
        defaultDocumentId={selected?.id ?? ""}
        defaultSampledOn={selected?.document_date ?? ""}
      />
    </div>
  );
}
