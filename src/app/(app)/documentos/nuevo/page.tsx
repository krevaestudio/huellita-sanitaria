import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable, ReadOnlyNotice } from "../../pet-status";
import { pageClass } from "../../styles";
import { PageHeader } from "../../ui/page-header";
import { UploadForm } from "./upload-form";

export default function NewDocumentPage() {
  return (
    <section className={pageClass}>
      <PageHeader title={t.documents.uploadTitle} back={{ href: "/documentos", label: t.documents.back }} />
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <NewDocument />
      </Suspense>
    </section>
  );
}

async function NewDocument() {
  const { pet, error } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={error} />;
  if (pet.readOnly) return <ReadOnlyNotice />;
  return <UploadForm petId={pet.id} />;
}
