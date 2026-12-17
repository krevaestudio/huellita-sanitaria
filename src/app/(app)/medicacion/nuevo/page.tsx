import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { todayIn } from "@/lib/medications/dates";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable, ReadOnlyNotice } from "../../pet-status";
import { backLinkClass } from "../../styles";
import { ActionForm } from "../action-form";
import { createMedication } from "../actions";
import { InfoFields, RegimenFields } from "../fields";

const m = t.medications;

export default function NewMedicationPage() {
  return (
    <section className="space-y-4">
      <Link href="/medicacion" className={backLinkClass}>
        ← {m.back}
      </Link>
      <h1 className="text-2xl font-semibold text-foreground">{m.newTitle}</h1>
      <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
        <NewMedication />
      </Suspense>
    </section>
  );
}

async function NewMedication() {
  const { pet, error } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={error} />;
  if (pet.readOnly) return <ReadOnlyNotice />;
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <ActionForm action={createMedication} submitLabel={m.create} pendingLabel={m.creating}>
        <h2 className="font-medium text-foreground">{m.sections.info}</h2>
        <InfoFields />
        <h2 className="border-t border-border pt-4 font-medium text-foreground">{m.sections.regimen}</h2>
        <RegimenFields defaults={{ starts_on: todayIn(new Date()) }} />
      </ActionForm>
    </div>
  );
}
