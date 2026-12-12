import { t } from "@/lib/i18n";

export const PANELS = ["hemogram", "biochemistry", "urinalysis", "endocrine", "other"] as const;
export type Panel = (typeof PANELS)[number];

function isPanel(value: string): value is Panel {
  return (PANELS as readonly string[]).includes(value);
}

/** Known panel codes are translated; anything else (e.g. imported text) is shown as stored. */
export function panelLabel(panel: string | null): string {
  if (!panel) return t.studies.noPanel;
  return isPanel(panel) ? t.studies.panels[panel] : panel;
}
