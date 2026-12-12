import Link from "next/link";
import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/medications/dates";
import { frequencyLabel } from "@/lib/medications/presets";
import { pickRegimen } from "@/lib/medications/regimens";
import { fill } from "@/lib/medications/text";
import type { Medication } from "./data";
import { listRowLinkClass } from "../styles";
import { frequencyLabels, regimenHeadline, StatusBadge } from "./regimen-summary";

const m = t.medications;
const linkClass = "min-w-0 font-semibold [overflow-wrap:anywhere] text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring";

/** `quantity`/`frequency` are the two halves of `dose`, null when there is no regimen. */
type Row = { medication: Medication; dose: string; quantity: string | null; frequency: string | null; since: string };

function toRows(medications: readonly Medication[], today: string): Row[] {
  return medications.map((medication) => {
    const pick = pickRegimen(medication.medication_regimens, today);
    if (!pick) return { medication, dose: m.noRegimen, quantity: null, frequency: null, since: "—" };
    const date = formatDate(pick.regimen.starts_on);
    return {
      medication,
      dose: regimenHeadline(pick.regimen),
      quantity: pick.regimen.dose,
      frequency: frequencyLabel(pick.regimen.frequency_hours, frequencyLabels),
      since: pick.state === "upcoming" ? fill(m.startsOn, { date }) : date,
    };
  });
}

/** Compact list: a table on desktop, cards on mobile. */
export function MedicationList({ medications, today }: { medications: readonly Medication[]; today: string }) {
  const rows = toRows(medications, today);
  const c = m.columns;
  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">{c.name}</th>
              <th scope="col" className="px-4 py-2 font-medium">{c.purpose}</th>
              <th scope="col" className="px-4 py-2 font-medium">{c.dose}</th>
              <th scope="col" className="px-4 py-2 font-medium">{c.since}</th>
              <th scope="col" className="px-4 py-2 font-medium">{c.status}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map(({ medication, dose, since }) => (
              <tr key={medication.id} className="align-top">
                <td className="px-4 py-3">
                  <Link href={`/medications/${medication.id}`} className={linkClass}>
                    {medication.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted">{medication.purpose ?? "—"}</td>
                <td className="px-4 py-3 font-medium text-foreground">{dose}</td>
                <td className="px-4 py-3 whitespace-nowrap text-muted">{since}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={medication.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-2 md:hidden">
        {rows.map(({ medication, dose, since }) => (
          <li key={medication.id}>
            {/* The whole card is the tap target. */}
            <Link
              href={`/medications/${medication.id}`}
              className="block space-y-1 rounded-xl border border-border bg-surface p-3 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="min-w-0 font-semibold [overflow-wrap:anywhere] text-foreground">{medication.name}</span>
                <StatusBadge status={medication.status} />
              </span>
              {medication.purpose && <span className="block text-sm text-muted">{medication.purpose}</span>}
              <span className="block text-sm font-medium text-foreground">{dose}</span>
              <span className="block text-sm text-muted">
                {m.columns.since}: {since}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Dashboard variant: the dose is the most prominent thing on the home screen. */
export function MedicationCompactList({ medications, today }: { medications: readonly Medication[]; today: string }) {
  if (medications.length === 0) return <p className="text-sm text-muted">{m.empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {toRows(medications, today).map(({ medication, quantity, frequency }) => (
        <li key={medication.id}>
          <Link href={`/medications/${medication.id}`} className={`${listRowLinkClass} items-start justify-between gap-3 py-3`}>
            <span className="min-w-0 space-y-0.5">
              <span className="block font-semibold [overflow-wrap:anywhere] text-foreground">{medication.name}</span>
              {quantity ? (
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-2xl font-semibold text-foreground">{quantity}</span>
                  <span className="text-muted">{frequency}</span>
                </span>
              ) : (
                <span className="block text-sm text-muted">{m.noRegimen}</span>
              )}
              {medication.purpose && <span className="block text-sm text-muted">{medication.purpose}</span>}
            </span>
            {medication.status !== "active" && <StatusBadge status={medication.status} />}
          </Link>
        </li>
      ))}
    </ul>
  );
}
