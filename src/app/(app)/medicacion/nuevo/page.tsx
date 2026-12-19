import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { todayIn } from "@/lib/medications/dates";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable, ReadOnlyNotice } from "../../pet-status";
import { pageClass } from "../../styles";
import { PageHeader } from "../../ui/page-header";
import { Section } from "../../ui/section";
import { ActionForm } from "../action-form";
import { createMedication } from "../actions";
import { InfoFields, RegimenFields } from "../fields";

const m = t.medications;

export default function NewMedicationPage() {
  return (
    <section className={pageClass}>
      <PageHeader title={m.newTitle} back={{ href: "/medicacion", label: m.back }} />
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
    <ActionForm action={createMedication} submitLabel={m.create} pendingLabel={m.creating} layout="sections">
      <Section title={m.sections.info}>
        <InfoFields />
      </Section>
      <Section title={m.sections.regimen}>
        <RegimenFields defaults={{ starts_on: todayIn(new Date()) }} />
      </Section>
    </ActionForm>
  );
}
