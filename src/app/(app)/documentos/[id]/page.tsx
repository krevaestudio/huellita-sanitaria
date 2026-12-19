import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { kindLabel } from "@/lib/documents/kinds";
import { filenameFromStoragePath, formatDocumentDate, formatUploadedAt, isUuid } from "@/lib/documents/metadata";
import { buildExtractionPrompt } from "@/lib/extraction/prompt";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable } from "../../pet-status";
import { DocumentResults } from "../../estudios/document-results";
import {
  backLinkClass,
  detailsBodyClass,
  detailsClass,
  pageClass,
  primaryButtonClass,
  secondaryButtonClass,
  summaryClass,
} from "../../styles";
import { RiskZone, Section } from "../../ui/section";
import { DeleteButton } from "./delete-button";
import { EditForm } from "./edit-form";
import { ExtractionPanel } from "./extraction-panel";
import { errorSummary } from "@/lib/security/log";

const SIGNED_URL_TTL_SECONDS = 10 * 60;
// Formats browsers render natively in <img>; HEIC is offered as a download only.
const PREVIEWABLE_IMAGES = ["image/jpeg", "image/png", "image/webp"];

export default function DocumentPage({ params }: PageProps<"/documentos/[id]">) {
  return (
    <section className={pageClass}>
      <Link href="/documentos" className={backLinkClass}>
        ← {t.documents.back}
      </Link>
      <Suspense fallback={<p className="text-muted">{t.documents.loading}</p>}>
        <DocumentDetail params={params} />
      </Suspense>
    </section>
  );
}

async function DocumentDetail({ params }: Pick<PageProps<"/documentos/[id]">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;

  const { data: doc, error } = await supabase
    .from("documents")
    .select("id, kind, title, document_date, issuer, notes, storage_path, mime_type, created_at")
    .eq("id", id)
    .eq("pet_id", pet.id)
    .maybeSingle();
  if (error) {
    console.error("Failed to load document", id, errorSummary(error));
    return (
      <p role="alert" className="text-danger">
        {t.documents.loadError}
      </p>
    );
  }
  if (!doc) notFound();

  const bucket = supabase.storage.from("documents");
  const [view, download, existing] = await Promise.all([
    bucket.createSignedUrl(doc.storage_path, SIGNED_URL_TTL_SECONDS),
    bucket.createSignedUrl(doc.storage_path, SIGNED_URL_TTL_SECONDS, {
      download: filenameFromStoragePath(doc.storage_path),
    }),
    // Lets the extraction preview warn before adding a second copy of the same report.
    supabase.from("lab_results").select("id", { count: "exact", head: true }).eq("document_id", doc.id),
  ]);
  if (existing.error) console.error("Failed to count document results", id, errorSummary(existing.error));
  if (view.error || download.error) console.error("Failed to sign document URL", id, errorSummary(view.error ?? download.error));
  const viewUrl = view.data?.signedUrl ?? null;
  const downloadUrl = download.data?.signedUrl ?? null;

  const details: [string, string][] = [
    [t.documents.fields.kind, kindLabel(doc.kind)],
    [t.documents.fields.date, doc.document_date ? formatDocumentDate(doc.document_date) : t.documents.noDate],
    [t.documents.fields.issuer, doc.issuer ?? t.dashboard.unknown],
    [t.documents.fields.uploadedAt, formatUploadedAt(doc.created_at)],
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold break-words text-foreground">{doc.title}</h1>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <dt className="text-muted">{label}:</dt>
              <dd className="min-w-0 break-words text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        {doc.notes && <p className="pt-2 whitespace-pre-line text-foreground">{doc.notes}</p>}
      </header>

      <Section>
        {viewUrl && downloadUrl ? (
          <>
            <div className="flex flex-wrap gap-2">
              <a href={viewUrl} target="_blank" rel="noopener noreferrer" className={`${primaryButtonClass} min-h-11`}>
                {t.documents.open}
              </a>
              <a href={downloadUrl} className={`${secondaryButtonClass} min-h-11`}>
                {t.documents.download}
              </a>
            </div>
            <Preview url={viewUrl} mimeType={doc.mime_type} title={doc.title} />
          </>
        ) : (
          <p role="alert" className="text-danger">
            {t.documents.linkError}
          </p>
        )}
      </Section>

      <DocumentResults
        supabase={supabase}
        petId={pet.id}
        documentId={doc.id}
        isLabResult={doc.kind === "lab_result"}
        readOnly={pet.readOnly}
      />

      {!pet.readOnly && (
        <>
          {/* Open by default only for lab reports; other kinds can still use it on demand. */}
          <details className={detailsClass} open={doc.kind === "lab_result"}>
            <summary className={summaryClass}>{t.extraction.title}</summary>
            <div className={detailsBodyClass}>
              <ExtractionPanel
                key={doc.id}
                documentId={doc.id}
                isPdf={doc.mime_type === "application/pdf"}
                prompt={buildExtractionPrompt({
                  title: doc.title,
                  documentDate: doc.document_date,
                  issuer: doc.issuer,
                  species: pet.species,
                })}
                documentDate={doc.document_date}
                existingCount={existing.count ?? 0}
              />
            </div>
          </details>

          <details className={detailsClass}>
            <summary className={summaryClass}>{t.documents.edit}</summary>
            <div className={detailsBodyClass}>
              <EditForm
                id={doc.id}
                defaults={{
                  kind: doc.kind,
                  title: doc.title,
                  document_date: doc.document_date,
                  issuer: doc.issuer,
                  notes: doc.notes,
                }}
              />
            </div>
          </details>

          <RiskZone>
            <DeleteButton id={doc.id} />
          </RiskZone>
        </>
      )}
    </div>
  );
}

function Preview({ url, mimeType, title }: { url: string; mimeType: string | null; title: string }) {
  if (mimeType && PREVIEWABLE_IMAGES.includes(mimeType)) {
    return (
      // Short-lived signed URL from Supabase: next/image would need remote host config and caching.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={title} className="max-h-[70vh] w-full rounded-lg object-contain" />
    );
  }
  if (mimeType === "application/pdf") {
    // Mobile browsers do not render PDFs inside an iframe; point to the "open" button instead.
    return (
      <>
        {/*
          No sandbox attribute: Chrome refuses to start its built-in PDF viewer inside a sandboxed
          frame (it shows a blocked-page icon instead). The frame is still isolated: it loads a
          short-lived signed URL from the Supabase storage origin, which is cross-origin to the
          app (no access to this page), the CSP frame-src pins that single origin, and uploads are
          signature-checked PDFs that cannot be overwritten (0010_storage_no_overwrite.sql).
        */}
        <iframe
          src={url}
          title={t.documents.pdfPreviewTitle}
          className="hidden h-[70vh] w-full rounded-lg border border-border bg-surface-muted md:block"
        />
        {/* Fallback for browsers that still do not render the PDF inside the frame. */}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-sm text-accent hover:underline"
        >
          {t.documents.pdfOpenInNewTab}
        </a>
        <p className="text-sm text-muted md:hidden">{t.documents.pdfMobileHint}</p>
      </>
    );
  }
  return <p className="text-sm text-muted">{t.documents.previewUnavailable}</p>;
}
