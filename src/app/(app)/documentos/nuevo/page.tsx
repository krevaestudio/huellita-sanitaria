import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable } from "../../pet-status";
import { backLinkClass } from "../../styles";
import { UploadForm } from "./upload-form";

export default function NewDocumentPage() {
  return (
    <section className="space-y-4">
      <Link href="/documentos" className={backLinkClass}>
        ← {t.documents.back}
      </Link>
      <h1 className="text-2xl font-semibold text-foreground">{t.documents.uploadTitle}</h1>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <NewDocument />
      </Suspense>
    </section>
  );
}

async function NewDocument() {
  const { pet, error } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={error} />;
  return <UploadForm petId={pet.id} />;
}
