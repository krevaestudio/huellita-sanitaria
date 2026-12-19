import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { isUuid } from "@/lib/documents/metadata";
import { todayIn } from "@/lib/medications/dates";
import { pickRegimen, sortRegimensNewestFirst } from "@/lib/medications/regimens";
import { MEDICATION_STATUSES } from "@/lib/medications/status";
import { fill } from "@/lib/medications/text";
import { getCurrentPet } from "@/lib/pet";
import { PetUnavailable } from "../../pet-status";
import { backLinkClass, cardClass, detailsBodyClass, detailsClass, field, inputClass, pageClass, summaryClass } from "../../styles";
import { RiskZone } from "../../ui/section";
import { ActionForm } from "../action-form";
import { changeDose, setMedicationStatus, updateMedication } from "../actions";
import { MEDICATION_COLUMNS } from "../data";
import { InfoFields, RegimenFields } from "../fields";
import { RegimenSummary, StatusBadge } from "../regimen-summary";
import { DeleteMedicationButton } from "./delete-button";
import { errorSummary } from "@/lib/security/log";

const m = t.medications;

export default function MedicationPage({ params }: PageProps<"/medicacion/[id]">) {
  return (
    <section className={pageClass}>
      <Link href="/medicacion" className={backLinkClass}>
        ← {m.back}
      </Link>
      <Suspense fallback={<p className="text-muted">{m.loading}</p>}>
        <MedicationDetail params={params} />
      </Suspense>
    </section>
  );
}

function LoadError() {
  return (
    <p role="alert" className="text-danger">
      {m.loadError}
    </p>
  );
}

async function MedicationDetail({ params }: Pick<PageProps<"/medicacion/[id]">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const { supabase, pet, error: petError } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={petError} />;

  const medicationResult = await supabase
    .from("medications")
    .select(MEDICATION_COLUMNS)
    .eq("id", id)
    .eq("pet_id", pet.id)
    .maybeSingle();
  if (medicationResult.error) {
    console.error("Failed to load medication", id, errorSummary(medicationResult.error));
    return <LoadError />;
  }
  const medication = medicationResult.data;
  if (!medication) notFound();

  const today = todayIn(new Date());
  const pick = pickRegimen(medication.medication_regimens, today);
  const history = sortRegimensNewestFirst(medication.medication_regimens);
  const subtitle = [medication.active_ingredient, medication.strength].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold break-words text-foreground">{medication.name}</h1>
          <StatusBadge status={medication.status} />
        </div>
        {medication.purpose && <p className="whitespace-pre-line text-foreground">{medication.purpose}</p>}
        {subtitle && <p className="text-muted">{subtitle}</p>}
        {medication.prescriber && <p className="text-sm text-muted">{fill(m.prescribedBy, { name: medication.prescriber })}</p>}
        {medication.notes && <p className="whitespace-pre-line text-muted">{medication.notes}</p>}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]">
        <section className={`${cardClass} lg:col-start-1 lg:row-start-1`}>
          {pick ? (
            <RegimenSummary regimen={pick.regimen} upcoming={pick.state === "upcoming"} />
          ) : (
            <p className="text-sm text-muted">{m.noRegimen}</p>
          )}
        </section>

        {!pet.readOnly && (
          <div className="min-w-0 space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <details className={detailsClass}>
              <summary className={summaryClass}>{m.changeDose}</summary>
              <div className={`${detailsBodyClass} space-y-3`}>
                <p className="text-sm text-muted">{m.changeDoseHint}</p>
                <ActionForm
                  layout="fields"
                  action={changeDose.bind(null, medication.id)}
                  submitLabel={m.changeDoseSubmit}
                  pendingLabel={m.saving}
                  resetOnSuccess
                >
                  <RegimenFields
                    defaults={{
                      dose: pick?.regimen.dose,
                      frequency_hours: pick?.regimen.frequency_hours,
                      instructions: pick?.regimen.instructions,
                      starts_on: today,
                    }}
                  />
                </ActionForm>
              </div>
            </details>

            <details className={detailsClass}>
              <summary className={summaryClass}>{m.changeStatus}</summary>
              <div className={detailsBodyClass}>
                <ActionForm action={setMedicationStatus.bind(null, medication.id)} submitLabel={m.save} pendingLabel={m.saving} layout="fields">
                  <label className={field("select")}>
                    {m.statusLabel}
                    <select name="status" defaultValue={medication.status} className={inputClass}>
                      {MEDICATION_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {m.statuses[status]}
                        </option>
                      ))}
                    </select>
                  </label>
                </ActionForm>
              </div>
            </details>

            <details className={detailsClass}>
              <summary className={summaryClass}>{m.edit}</summary>
              <div className={detailsBodyClass}>
                <ActionForm action={updateMedication.bind(null, medication.id)} submitLabel={m.save} pendingLabel={m.saving} layout="fields">
                  <InfoFields
                    defaults={{
                      name: medication.name,
                      purpose: medication.purpose,
                      active_ingredient: medication.active_ingredient,
                      strength: medication.strength,
                      prescriber: medication.prescriber,
                      notes: medication.notes,
                    }}
                  />
                </ActionForm>
              </div>
            </details>
          </div>
        )}

        <section className="space-y-3 lg:col-start-1 lg:row-start-2">
          <h2 className="text-lg font-semibold text-foreground">{m.regimenHistory}</h2>
          <ol className="space-y-3 border-l-2 border-border pl-4">
            {history.map((regimen) => {
              const highlighted = regimen.id === pick?.regimen.id;
              return (
                <li
                  key={regimen.id}
                  className={`rounded-xl border p-3 ${highlighted ? "border-accent bg-surface" : "border-border bg-surface-muted"}`}
                >
                  {highlighted && (
                    <p className="mb-1 text-xs font-semibold text-accent uppercase">
                      {pick?.state === "upcoming" ? m.upcomingBadge : m.currentBadge}
                    </p>
                  )}
                  <RegimenSummary regimen={regimen} upcoming={regimen.starts_on > today} />
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {!pet.readOnly && (
        <RiskZone>
          <DeleteMedicationButton id={medication.id} />
        </RiskZone>
      )}
    </div>
  );
}
