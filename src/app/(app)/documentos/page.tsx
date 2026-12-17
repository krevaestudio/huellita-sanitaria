import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { kindLabel } from "@/lib/documents/kinds";
import { DOCUMENT_KINDS, formatDocumentDate, isDocumentKind, type DocumentKind } from "@/lib/documents/metadata";
import { getCurrentPet } from "@/lib/pet";
import { EditorsOnly, PetUnavailable } from "../pet-status";
import { primaryButtonClass } from "../styles";
import { errorSummary } from "@/lib/security/log";

export default function DocumentsPage({ searchParams }: PageProps<"/documentos">) {
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">{t.documents.title}</h1>
        <EditorsOnly>
          <Link href="/documentos/nuevo" className={primaryButtonClass}>
            {t.documents.upload}
          </Link>
        </EditorsOnly>
      </header>
      <Suspense fallback={<p className="text-muted">{t.documents.loading}</p>}>
        <DocumentList searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function DocumentList({ searchParams }: Pick<PageProps<"/documentos">, "searchParams">) {
  const { kind } = await searchParams;
  const filter = isDocumentKind(kind) ? kind : null;

  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;

  let query = supabase
    .from("documents")
    .select("id, kind, title, document_date, issuer")
    .eq("pet_id", pet.id);
  if (filter) query = query.eq("kind", filter);

  const { data: documents, error } = await query
    .order("document_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load documents", errorSummary(error));
    return (
      <p role="alert" className="text-danger">
        {t.documents.loadError}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <KindFilter active={filter} />
      {documents.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-4 text-muted">
          {filter ? t.documents.emptyFiltered : t.documents.empty}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {documents.map((doc) => (
            <li key={doc.id}>
              <Link
                href={`/documentos/${doc.id}`}
                className="flex flex-col gap-1 p-4 hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0">
                  <span className="line-clamp-2 font-medium break-words text-foreground">{doc.title}</span>
                  <span className="block text-sm text-muted">
                    {[kindLabel(doc.kind), doc.issuer].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-sm text-muted">
                  {doc.document_date ? formatDocumentDate(doc.document_date) : t.documents.noDate}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function KindFilter({ active }: { active: DocumentKind | null }) {
  const options: { kind: DocumentKind | null; label: string }[] = [
    { kind: null, label: t.documents.filterAll },
    ...DOCUMENT_KINDS.map((kind) => ({ kind, label: kindLabel(kind) })),
  ];
  return (
    <nav aria-label={t.documents.filterLabel} className="flex gap-2 overflow-x-auto pb-1 text-sm">
      {options.map(({ kind, label }) => {
        const selected = kind === active;
        return (
          <Link
            key={kind ?? "all"}
            href={kind ? `/documentos?kind=${kind}` : "/documentos"}
            aria-current={selected ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-ring ${
              selected
                ? "border-accent bg-accent text-on-accent"
                : "border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
