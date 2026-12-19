import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable, ReadOnlyNotice } from "../../../pet-status";
import { pageClass, primaryButtonClass } from "../../../styles";
import { PageHeader } from "../../../ui/page-header";
import { Section } from "../../../ui/section";
import { loadDocumentOptions } from "../../data";
import { ResultsEntryForm } from "./results-entry-form";

const s = t.studies;

export default function NewResultsPage({ searchParams }: PageProps<"/estudios/resultados/nuevo">) {
  return (
    <section className={pageClass}>
      <PageHeader title={s.entry.title} back={{ href: "/estudios", label: s.back }} />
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
      <Section className="max-w-xl">
        <p className="text-muted">{s.entry.noLabDocuments}</p>
        <Link href="/documentos/nuevo" className={`${primaryButtonClass} min-h-11`}>
          {s.entry.uploadDocument}
        </Link>
      </Section>
    );
  }

  const selected = typeof document === "string" && isUuid(document) ? labDocuments.find((doc) => doc.id === document) : undefined;
  // Remount when the preselected document changes: the route stays mounted between visits.
  return (
    <ResultsEntryForm
      key={selected?.id ?? "none"}
      documents={labDocuments}
      defaultDocumentId={selected?.id ?? ""}
      defaultSampledOn={selected?.document_date ?? ""}
    />
  );
}
