"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { setCurrentPetCookie } from "@/lib/pet";
import { parsePetForm } from "@/lib/pets/form";
import { inviteOrigin, inviteUrl } from "@/lib/pets/invites";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

export type PetActionResult = { ok: true; redirectTo: string } | { ok: false; error: string };

const errors = t.pets.errors;

export async function createPet(formData: FormData): Promise<PetActionResult> {
  const parsed = parsePetForm(formData);
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const pet = parsed.value;

  const supabase = await createClient();
  // The RPC inserts the pet and the caller's membership in one transaction.
  const { data: petId, error } = await supabase.rpc("create_pet", {
    p_name: pet.name,
    p_species: pet.species,
    p_breed: pet.breed,
    p_sex: pet.sex,
    p_birth_date: pet.birth_date,
    p_weight_kg: pet.weight_kg,
    p_notes: pet.notes,
  });
  if (error || !petId) {
    console.error("Failed to create pet", errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }

  // The new pet becomes the current one.
  await setCurrentPetCookie(petId);
  revalidatePath("/", "layout");
  return { ok: true, redirectTo: "/" };
}

export async function updatePet(id: string, formData: FormData): Promise<PetActionResult> {
  if (!isUuid(id)) return { ok: false, error: errors.saveFailed };

  const supabase = await createClient();
  // RLS limits both queries to pets the caller belongs to; no row means no access.
  const { data: current, error: loadError } = await supabase.from("pets").select("sex").eq("id", id).maybeSingle();
  if (loadError || !current) {
    console.error("Failed to load pet for update", id, errorSummary(loadError));
    return { ok: false, error: errors.saveFailed };
  }

  // A free-text sex stored before the form existed stays valid if left unchanged.
  const parsed = parsePetForm(formData, { legacySex: current.sex });
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };

  const { data, error } = await supabase.from("pets").update(parsed.value).eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to update pet", id, errorSummary(error));
    return { ok: false, error: errors.saveFailed };
  }

  revalidatePath("/", "layout");
  return { ok: true, redirectTo: "/" };
}

/** Switches the current pet (form action of the header's pet menu). */
export async function selectPet(formData: FormData): Promise<void> {
  const petId = formData.get("pet_id");
  if (typeof petId === "string" && isUuid(petId)) {
    const supabase = await createClient();
    // RLS returns the pet only to its members.
    const { data, error } = await supabase.from("pets").select("id").eq("id", petId).maybeSingle();
    if (error) console.error("Failed to check pet membership", petId, errorSummary(error));
    if (data) {
      await setCurrentPetCookie(data.id);
      revalidatePath("/", "layout");
    }
  }
  redirect("/");
}

export type InviteResult = { ok: true; url: string; expiresAt: string } | { ok: false; error: string };

/** Creates a single-use invite link for a pet the caller belongs to (the RPC checks membership). */
export async function createInvite(petId: string): Promise<InviteResult> {
  const failed = { ok: false, error: t.pets.members.inviteFailed } as const;
  if (!isUuid(petId)) return failed;

  const origin = inviteOrigin(process.env.NEXT_PUBLIC_SITE_URL, await headers());
  if (!origin) {
    console.error("Cannot build invite URL: NEXT_PUBLIC_SITE_URL is unset and the request has no host header");
    return failed;
  }

  const supabase = await createClient();
  const { data: token, error } = await supabase.rpc("create_pet_invite", { p_pet_id: petId });
  if (error || !token) {
    console.error("Failed to create invite", petId, errorSummary(error));
    return failed;
  }
  const { data: invite, error: loadError } = await supabase
    .from("pet_invites")
    .select("expires_at")
    .eq("token", token)
    .maybeSingle();
  if (loadError || !invite) {
    console.error("Failed to load new invite", petId, errorSummary(loadError));
    return failed;
  }

  return { ok: true, url: inviteUrl(origin, token), expiresAt: invite.expires_at };
}
