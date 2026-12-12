import type { Enums } from "@/lib/supabase/database.types";

export type MedicationStatus = Enums<"medication_status">;

export const MEDICATION_STATUSES = ["active", "paused", "stopped", "completed"] as const satisfies readonly MedicationStatus[];
export const CURRENT_STATUSES = ["active", "paused"] as const satisfies readonly MedicationStatus[];

export function isMedicationStatus(value: unknown): value is MedicationStatus {
  return typeof value === "string" && (MEDICATION_STATUSES as readonly string[]).includes(value);
}

export function isCurrentStatus(status: MedicationStatus): boolean {
  return (CURRENT_STATUSES as readonly string[]).includes(status);
}
