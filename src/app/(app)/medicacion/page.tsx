import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { todayIn } from "@/lib/medications/dates";
import { isCurrentStatus } from "@/lib/medications/status";
import { getCurrentPet } from "@/lib/pet";
import { EditorsOnly, PetUnavailable } from "../pet-status";
import { detailsBodyClass, detailsClass, primaryButtonClass, summaryClass } from "../styles";
import { loadMedications } from "./data";
import { MedicationList } from "./medication-list";

const m = t.medications;

export default function MedicationsPage() {
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">{m.title}</h1>
        <EditorsOnly>
          <Link href="/medicacion/nuevo" className={primaryButtonClass}>
            {m.add}
          </Link>
        </EditorsOnly>
      </header>
      <Suspense fallback={<p className="text-muted">{m.loading}</p>}>
        <MedicationsContent />
      </Suspense>
    </section>
  );
}

async function MedicationsContent() {
  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;

  const medications = await loadMedications(supabase, pet.id);
  if (!medications) {
    return (
      <p role="alert" className="text-danger">
        {m.loadError}
      </p>
    );
  }

  const today = todayIn(new Date());
  const current = medications.filter((med) => isCurrentStatus(med.status));
  const past = medications.filter((med) => !isCurrentStatus(med.status));

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-foreground">{m.activeTitle}</h2>
        {current.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-4 text-muted">{m.empty}</p>
        ) : (
          <MedicationList medications={current} today={today} />
        )}
      </section>

      <details className={detailsClass}>
        <summary className={summaryClass}>
          {m.history} ({past.length})
        </summary>
        <div className={detailsBodyClass}>
          {past.length === 0 ? (
            <p className="text-sm text-muted">{m.historyEmpty}</p>
          ) : (
            <MedicationList medications={past} today={today} />
          )}
        </div>
      </details>
    </div>
  );
}
