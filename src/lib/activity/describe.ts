import { fill } from "@/lib/medications/text";

/** Values written by the `log_activity` trigger (0011_activity_log.sql). */
export const ACTIVITY_ACTIONS = ["created", "updated", "deleted"] as const;
export const ACTIVITY_ENTITIES = [
  "pet",
  "document",
  "medication",
  "medication_regimen",
  "study_order",
  "lab_result",
  "diagnosis",
  "ai_analysis",
] as const;

export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];
export type ActivityEntity = (typeof ACTIVITY_ENTITIES)[number];

export type ActivityEntry = {
  actor_id: string | null;
  actor_name: string | null;
  action: string;
  entity_type: string;
  entity_label: string | null;
};

/** The `activity` section of a dictionary (see src/lib/i18n). */
export type ActivityStrings = {
  someone: string;
  you: string;
  untitled: string;
  unknownChange: string;
  actions: Record<ActivityAction, string>;
  entities: Record<ActivityEntity, string>;
};

function isAction(value: string): value is ActivityAction {
  return (ACTIVITY_ACTIONS as readonly string[]).includes(value);
}

function isEntity(value: string): value is ActivityEntity {
  return (ACTIVITY_ENTITIES as readonly string[]).includes(value);
}

/** One log entry as a sentence, e.g. "Caro borró el documento «Análisis de sangre»". */
export function describeActivity(entry: ActivityEntry, strings: ActivityStrings, currentUserId: string | null): string {
  const name = entry.actor_name?.trim() || strings.someone;
  const actor = entry.actor_id !== null && entry.actor_id === currentUserId ? `${name} (${strings.you})` : name;

  if (!isAction(entry.action) || !isEntity(entry.entity_type)) {
    return fill(strings.unknownChange, { actor });
  }
  const item = fill(strings.entities[entry.entity_type], { label: entry.entity_label?.trim() || strings.untitled });
  return fill(strings.actions[entry.action], { actor, item });
}

/** When the change happened, as date and time in the app's time zone. */
export function formatActivityTime(iso: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(new Date(iso));
}
