"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { parsePetForm } from "@/lib/pets/form";
import { createClient } from "@/lib/supabase/server";

export type PetActionResult = { ok: true; redirectTo: string } | { ok: false; error: string };

const errors = t.pets.errors;

export async function createPet(formData: FormData): Promise<PetActionResult> {
  const parsed = parsePetForm(formData);
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const pet = parsed.value;

  const supabase = await createClient();
  // The RPC inserts the pet and the caller's membership in one transaction.
  const { error } = await supabase.rpc("create_pet", {
    p_name: pet.name,
    p_species: pet.species,
    p_breed: pet.breed,
    p_sex: pet.sex,
    p_birth_date: pet.birth_date,
    p_weight_kg: pet.weight_kg,
    p_notes: pet.notes,
  });
  if (error) {
    console.error("Failed to create pet", error);
    return { ok: false, error: errors.saveFailed };
  }

  revalidatePath("/", "layout");
  return { ok: true, redirectTo: "/" };
}

export async function updatePet(id: string, formData: FormData): Promise<PetActionResult> {
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };

  const supabase = await createClient();
  // RLS limits both queries to pets the caller belongs to; no row means no access.
  const { data: current, error: loadError } = await supabase.from("pets").select("sex").eq("id", id).maybeSingle();
  if (loadError || !current) {
    console.error("Failed to load pet for update", id, loadError);
    return { ok: false, error: errors.saveFailed };
  }

  // A free-text sex stored before the form existed stays valid if left unchanged.
  const parsed = parsePetForm(formData, { legacySex: current.sex });
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };

  const { data, error } = await supabase.from("pets").update(parsed.value).eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to update pet", id, error);
    return { ok: false, error: errors.saveFailed };
  }

  revalidatePath("/", "layout");
  return { ok: true, redirectTo: "/" };
}
