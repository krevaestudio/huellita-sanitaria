import { t } from "@/lib/i18n";
import type { ResultFlag } from "@/lib/studies/flags";

const badgeTone: Record<ResultFlag, string> = {
  low: "border-danger text-danger",
  high: "border-danger text-danger",
  abnormal: "border-warning-border bg-warning-bg text-warning-fg",
  normal: "border-border text-muted",
};

/** Direction cue that doesn't rely on color; the label text stays the accessible name. */
const flagGlyph: Partial<Record<ResultFlag, string>> = { low: "↓", high: "↑" };

export function FlagBadge({ flag }: { flag: ResultFlag | null }) {
  if (!flag) return <span className="text-muted">{t.studies.noFlag}</span>;
  return (
    <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border px-2 py-0.5 text-xs font-medium ${badgeTone[flag]}`}>
      {flagGlyph[flag] && <span aria-hidden="true">{flagGlyph[flag]}</span>}
      {t.studies.flags[flag]}
    </span>
  );
}

/** Left accent for the first cell of an out-of-range row. */
export function flagAccentClass(flag: ResultFlag | null): string {
  if (flag === "low" || flag === "high") return "border-l-4 border-l-danger";
  if (flag === "abnormal") return "border-l-4 border-l-warning-border";
  return "border-l-4 border-l-transparent";
}

export function flagValueClass(flag: ResultFlag | null): string {
  if (flag === "low" || flag === "high") return "font-semibold text-danger";
  if (flag === "abnormal") return "font-semibold text-warning-fg";
  return "text-foreground";
}
