import type { PetContext } from "@/lib/pet";
import type { Tables } from "@/lib/supabase/database.types";
import { errorSummary } from "@/lib/security/log";

type Supabase = PetContext["supabase"];

export type Regimen = Pick<
  Tables<"medication_regimens">,
  "id" | "dose" | "frequency_hours" | "starts_on" | "ends_on" | "instructions"
>;
export type Medication = Pick<
  Tables<"medications">,
  "id" | "name" | "purpose" | "active_ingredient" | "strength" | "status" | "prescriber" | "notes"
> & { medication_regimens: Regimen[] };

export const REGIMEN_COLUMNS = "id, dose, frequency_hours, starts_on, ends_on, instructions";
export const MEDICATION_COLUMNS = `id, name, purpose, active_ingredient, strength, status, prescriber, notes, medication_regimens(${REGIMEN_COLUMNS})`;

export async function loadMedications(supabase: Supabase, petId: string): Promise<Medication[] | null> {
  const { data, error } = await supabase
    .from("medications")
    .select(MEDICATION_COLUMNS)
    .eq("pet_id", petId)
    .order("name");
  if (error) {
    console.error("Failed to load medications", errorSummary(error));
    return null;
  }
  return data;
}
