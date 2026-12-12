import { t } from "@/lib/i18n";
import { formatDate } from "@/lib/medications/dates";
import { regimenSummary, type FrequencyLabels } from "@/lib/medications/presets";
import type { MedicationStatus } from "@/lib/medications/status";
import { fill } from "@/lib/medications/text";
import type { Regimen } from "./data";

const m = t.medications;

export const frequencyLabels: FrequencyLabels = { every: m.every, asNeeded: m.asNeeded, weekly: m.weekly };

/** "1/4 cada 12 h" */
export function regimenHeadline(regimen: Pick<Regimen, "dose" | "frequency_hours">): string {
  return regimenSummary(regimen, frequencyLabels);
}

export function regimenPeriod(regimen: Regimen, upcoming = false): string {
  const start = fill(upcoming ? m.startsOn : m.since, { date: formatDate(regimen.starts_on) });
  return regimen.ends_on ? `${start} ${fill(m.until, { date: formatDate(regimen.ends_on) })}` : start;
}

export function RegimenSummary({ regimen, upcoming = false }: { regimen: Regimen; upcoming?: boolean }) {
  return (
    <div className="space-y-1 text-sm">
      <p className="font-medium text-foreground">{regimenHeadline(regimen)}</p>
      {regimen.instructions && <p className="whitespace-pre-line text-foreground">{regimen.instructions}</p>}
      <p className="text-muted">{regimenPeriod(regimen, upcoming)}</p>
    </div>
  );
}

export function StatusBadge({ status }: { status: MedicationStatus }) {
  const tone = status === "active" ? "border-accent text-accent" : "border-border text-muted";
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium ${tone}`}>
      {m.statuses[status]}
    </span>
  );
}
