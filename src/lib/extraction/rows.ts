import { computeFlag } from "@/lib/studies/flags";
import { analyteCode } from "@/lib/studies/normalize";
import { PANELS, type Panel } from "@/lib/studies/panels";
import { parseReferenceText } from "@/lib/studies/reference";
import { MAX_RESULT_TEXT, type ResultRowInput } from "@/lib/studies/results-form";
import { parseResultValue } from "@/lib/studies/values";

/** One extracted value as the owner sees and edits it in the preview (plain strings). */
export type DraftRow = {
  panel: Panel;
  analyte: string;
  value: string;
  unit: string;
  reference: string;
  method: string;
};

/** A row ready for `lab_results` (without pet, document, date and lab, shared by the whole report). */
export type LabRow = ResultRowInput & { panel: Panel };

export type LabRowError = "analyteRequired" | "valueRequired" | "invalidPanel";

export const clipText = (value: string) => value.trim().slice(0, MAX_RESULT_TEXT);

export function isPanel(value: unknown): value is Panel {
  return typeof value === "string" && (PANELS as readonly string[]).includes(value);
}

/**
 * Derive the stored columns of one row. The printed reference is always kept in `ref_text`;
 * inclusive limits are also copied to `ref_low`/`ref_high`, while strict ones ("<65") stay
 * text-only so the flag keeps excluding the limit.
 */
export function buildLabRow(draft: DraftRow): { ok: true; value: LabRow } | { ok: false; error: LabRowError } {
  if (!isPanel(draft.panel)) return { ok: false, error: "invalidPanel" };
  const analyte = clipText(draft.analyte);
  if (!analyte) return { ok: false, error: "analyteRequired" };
  const value = parseResultValue(clipText(draft.value));
  if (!value) return { ok: false, error: "valueRequired" };

  const ref_text = clipText(draft.reference) || null;
  const bounds = ref_text ? parseReferenceText(ref_text) : null;
  const ref_low = bounds?.lowInclusive ? bounds.low : null;
  const ref_high = bounds?.highInclusive ? bounds.high : null;
  return {
    ok: true,
    value: {
      panel: draft.panel,
      analyte,
      analyte_code: analyteCode(analyte, draft.panel) || null,
      ...value,
      unit: clipText(draft.unit) || null,
      ref_low,
      ref_high,
      ref_text,
      method: clipText(draft.method) || null,
      flag: computeFlag({ ...value, ref_low, ref_high, ref_text }),
    },
  };
}
