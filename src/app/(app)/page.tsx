import Link from "next/link";
import { Suspense } from "react";
import { t } from "@/lib/i18n";
import { formatDate, todayIn } from "@/lib/medications/dates";
import { fill } from "@/lib/medications/text";
import { formatReference, formatValue } from "@/lib/studies/format";
import { isCurrentStatus } from "@/lib/medications/status";
import { getCurrentPet, type PetContext } from "@/lib/pet";
import { speciesLabel } from "@/lib/pets/species";
import { loadMedications } from "./medicacion/data";
import { MedicationCompactList } from "./medicacion/medication-list";
import { PetUnavailable, ReadOnlyNotice } from "./pet-status";
import { RESULT_COLUMNS, type LabResult } from "./estudios/data";
import { FlagBadge, flagValueClass } from "./estudios/flag-badge";
import { analyteHref } from "./estudios/results-table";
import { listRowLinkClass } from "./styles";
import { errorSummary } from "@/lib/security/log";

const d = t.dashboard;
const panelLinkClass = "inline-flex min-h-11 shrink-0 items-center text-sm text-accent hover:underline";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-muted">{t.dashboard.loading}</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const { supabase, pet, error } = await getCurrentPet();
  if (!pet) return <PetUnavailable error={error} />;

  const details = [
    speciesLabel(pet.species, t.pets.species),
    pet.breed,
    pet.weight_kg != null ? `${pet.weight_kg} kg` : null,
    pet.notes,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold text-foreground">{pet.name}</h1>
          {!pet.readOnly && (
            <Link href={`/mascotas/${pet.id}/editar`} aria-label={t.pets.editTitle} className={panelLinkClass}>
              {t.pets.edit}
            </Link>
          )}
        </div>
        {details.length > 0 && <p className="mt-1 text-muted">{details.join(" · ")}</p>}
      </header>
      {pet.readOnly && <ReadOnlyNotice />}

      <MedicationsPanel supabase={supabase} petId={pet.id} />

      <div className="grid gap-4 md:grid-cols-2">
        <LatestResultsPanel supabase={supabase} petId={pet.id} />
        <PendingStudiesPanel supabase={supabase} petId={pet.id} />
      </div>
    </div>
  );
}

function PanelHeader({ title, href, linkLabel }: { title: string; href: string; linkLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-medium text-foreground">{title}</h2>
      <Link href={href} className={panelLinkClass}>
        {linkLabel}
      </Link>
    </div>
  );
}

function PanelError() {
  return (
    <p role="alert" className="text-sm text-danger">
      {t.studies.loadError}
    </p>
  );
}

const MAX_DASHBOARD_RESULTS = 6;

/** Out-of-range values from the most recent sample date. */
async function LatestResultsPanel({ supabase, petId }: { supabase: PetContext["supabase"]; petId: string }) {
  const latest = await supabase
    .from("lab_results")
    .select("sampled_on")
    .eq("pet_id", petId)
    .order("sampled_on", { ascending: false })
    .limit(1)
    .maybeSingle();
  const sampledOn = latest.data?.sampled_on;
  const rows = sampledOn
    ? await supabase
        .from("lab_results")
        .select(RESULT_COLUMNS)
        .eq("pet_id", petId)
        .eq("sampled_on", sampledOn)
        .in("flag", ["low", "high", "abnormal"])
        .order("panel", { ascending: true, nullsFirst: true })
        .order("created_at", { ascending: true })
        .limit(MAX_DASHBOARD_RESULTS)
    : null;
  const error = latest.error ?? rows?.error;
  if (error) console.error("Failed to load latest results", errorSummary(error));
  // The panel lists out-of-range values, so open the studies page with the same filter when there are any.
  const resultsHref = rows?.data?.length ? "/estudios?out=1" : "/estudios";

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4">
      <PanelHeader title={d.latestResults} href={resultsHref} linkLabel={d.viewResults} />
      {error ? (
        <PanelError />
      ) : !sampledOn ? (
        <p className="text-sm text-muted">{d.noResults}</p>
      ) : !rows?.data?.length ? (
        <p className="text-sm text-muted">{fill(d.allInRange, { date: formatDate(sampledOn) })}</p>
      ) : (
        <>
          <p className="text-sm text-muted">{fill(d.outOfRangeOn, { date: formatDate(sampledOn) })}</p>
          <ul className="divide-y divide-border">
            {rows.data.map((row) => (
              <LatestResultRow key={row.id} row={row} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** The whole row links to the analyte history when the result has a normalized code. */
function LatestResultRow({ row }: { row: LabResult }) {
  const href = analyteHref(row);
  const layout = "flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm";
  const content = (
    <>
      <span className="min-w-0">
        <span className="font-medium [overflow-wrap:anywhere] text-foreground">{row.analyte}</span>
        <span className="text-muted"> — </span>
        <span className={flagValueClass(row.flag)}>{formatValue(row)}</span>
        <span className="text-muted"> ({formatReference(row)})</span>
      </span>
      <FlagBadge flag={row.flag} />
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className={`${listRowLinkClass} ${layout}`}>
          {content}
        </Link>
      ) : (
        <div className={`flex min-h-11 py-2 ${layout}`}>{content}</div>
      )}
    </li>
  );
}

async function PendingStudiesPanel({ supabase, petId }: { supabase: PetContext["supabase"]; petId: string }) {
  const { data: orders, error } = await supabase
    .from("study_orders")
    .select("id, title, valid_from")
    .eq("pet_id", petId)
    .eq("status", "pending")
    .order("valid_from", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) console.error("Failed to load pending study orders", errorSummary(error));

  return (
    <section className="min-w-0 space-y-3 rounded-xl border border-border bg-surface p-4">
      <PanelHeader title={d.pendingStudies} href="/estudios" linkLabel={d.viewOrders} />
      {error ? (
        <PanelError />
      ) : orders.length === 0 ? (
        <p className="text-sm text-muted">{d.noPendingStudies}</p>
      ) : (
        <ul className="divide-y divide-border">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 text-sm">
              <span className="min-w-0 font-medium break-words text-foreground">{order.title}</span>
              {order.valid_from && (
                <span className="text-muted">{fill(d.validFrom, { date: formatDate(order.valid_from) })}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function MedicationsPanel({ supabase, petId }: { supabase: PetContext["supabase"]; petId: string }) {
  const medications = await loadMedications(supabase, petId);
  const current = medications?.filter((med) => isCurrentStatus(med.status));

  return (
    <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium text-foreground">{t.dashboard.activeMedications}</h2>
        <Link href="/medicacion" className={panelLinkClass}>
          {t.medications.viewAll}
        </Link>
      </div>
      {current ? (
        <MedicationCompactList medications={current} today={todayIn(new Date())} />
      ) : (
        <p role="alert" className="text-sm text-danger">
          {t.medications.loadError}
        </p>
      )}
    </section>
  );
}
