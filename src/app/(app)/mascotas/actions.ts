"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { requireMyName } from "@/lib/account/name-server";
import { setCurrentPetCookie } from "@/lib/pet";
import { adoptionPath } from "@/lib/organizations/adoptions";
import { parseAnimalFields, parseMicrochip } from "@/lib/organizations/animals";
import { organizationErrorKey } from "@/lib/organizations/errors";
import { removePhotoFiles } from "@/lib/organizations/photo-files";
import { parseOwnerChoice } from "@/lib/organizations/team";
import { parsePetForm } from "@/lib/pets/form";
import { FOLDER_PAGE_SIZE, listFolderPaths } from "@/lib/pets/delete";
import { inviteOrigin, inviteUrl } from "@/lib/pets/invites";
import { memberErrorKey } from "@/lib/pets/members";
import { createClient } from "@/lib/supabase/server";
import { errorSummary } from "@/lib/security/log";

export type PetActionResult = { ok: true; redirectTo: string } | { ok: false; error: string };

const errors = t.pets.errors;

export async function createPet(formData: FormData): Promise<PetActionResult> {
  const parsed = parsePetForm(formData);
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const pet = parsed.value;
  const owner = parseOwnerChoice(formData.get("owner"));
  if (!owner.ok) return { ok: false, error: errors.saveFailed };
  const animal = owner.organizationId ? parseAnimalFields(formData) : null;
  if (animal && !animal.ok) return { ok: false, error: errors[animal.error] };

  const supabase = await createClient();
  const fields = {
    p_name: pet.name,
    p_species: pet.species,
    p_breed: pet.breed,
    p_sex: pet.sex,
    p_birth_date: pet.birth_date,
    p_weight_kg: pet.weight_kg,
    p_notes: pet.notes,
  };
  // Either RPC inserts the pet (and, for a personal pet, the caller's membership) in one
  // transaction; an organization animal is reached through the organization's team (0016).
  const { data: petId, error } =
    owner.organizationId && animal
      ? await supabase.rpc("create_org_pet", {
          p_org: owner.organizationId,
          ...fields,
          p_shelter_status: animal.value.shelter_status,
          p_intake_date: animal.value.intake_date,
          p_microchip: animal.value.microchip,
        })
      : await supabase.rpc("create_pet", fields);
  if (error || !petId) {
    const key = organizationErrorKey(error?.message);
    if (owner.organizationId && key !== "failed") {
      return { ok: false, error: t.organizations.errors[key] };
    }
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
  const { data: current, error: loadError } = await supabase
    .from("pets")
    .select("sex, organization_id")
    .eq("id", id)
    .maybeSingle();
  if (loadError || !current) {
    console.error("Failed to load pet for update", id, errorSummary(loadError));
    return { ok: false, error: errors.saveFailed };
  }

  // A free-text sex stored before the form existed stays valid if left unchanged.
  const parsed = parsePetForm(formData, { legacySex: current.sex });
  if (!parsed.ok) return { ok: false, error: errors[parsed.error] };
  const animal = current.organization_id
    ? parseAnimalFields(formData)
    : formData.has("microchip") // only offered for a pet that has one
      ? parseMicrochip(formData)
      : null;
  if (animal && !animal.ok) return { ok: false, error: errors[animal.error] };

  const { data, error } = await supabase
    .from("pets")
    .update({ ...parsed.value, ...animal?.value })
    .eq("id", id)
    .select("id")
    .maybeSingle();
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

/**
 * Creates a single-use invite link for a pet the caller belongs to (the RPC checks membership).
 * `name` comes from the form when the caller had no name yet.
 */
export async function createInvite(petId: string, name?: string): Promise<InviteResult> {
  const nameError = await requireMyName(await createClient(), name);
  if (nameError) return { ok: false, error: t.account.nameErrors[nameError] };
  // Shows the new name in the list, and stops asking for it.
  if (name !== undefined) revalidatePath("/", "layout");
  return createLink(
    petId,
    (supabase) => supabase.rpc("create_pet_invite", { p_pet_id: petId }),
    inviteUrl,
    t.pets.members.inviteFailed,
  );
}

/** Creates a single-use adoption link for an organization's animal (the RPC requires an organization admin). */
export async function createAdoptionInvite(petId: string): Promise<InviteResult> {
  return createLink(
    petId,
    (supabase) => supabase.rpc("create_adoption_invite", { p_pet: petId }),
    (origin, token) => `${origin}${adoptionPath(token)}`,
    t.pets.adoption.inviteFailed,
  );
}

async function createLink(
  petId: string,
  create: (
    supabase: Awaited<ReturnType<typeof createClient>>,
  ) => PromiseLike<{ data: string | null; error: { message?: string } | null }>,
  url: (origin: string, token: string) => string,
  failure: string,
): Promise<InviteResult> {
  const failed = { ok: false, error: failure } as const;
  if (!isUuid(petId)) return failed;

  const origin = inviteOrigin(process.env.NEXT_PUBLIC_SITE_URL, await headers());
  if (!origin) {
    console.error("Cannot build invite URL: NEXT_PUBLIC_SITE_URL is unset and the request has no host header");
    return failed;
  }

  const supabase = await createClient();
  const { data: token, error } = await create(supabase);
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

  return { ok: true, url: url(origin, token), expiresAt: invite.expires_at };
}

export type MemberActionResult = { ok: true } | { ok: false; error: string };

const memberErrors = t.pets.members.errors;

function memberFailure(context: string, petId: string, error: { message?: string } | null): MemberActionResult {
  const key = memberErrorKey(error?.message);
  if (key === "failed") console.error(context, petId, errorSummary(error));
  return { ok: false, error: memberErrors[key] };
}

function revalidatePet(petId: string) {
  revalidatePath(`/mascotas/${petId}/editar`);
  revalidatePath("/", "layout");
}

/** Owner removes a caregiver (the RPC checks ownership). */
export async function removeMember(petId: string, userId: string): Promise<MemberActionResult> {
  if (!isUuid(petId) || !isUuid(userId)) return { ok: false, error: memberErrors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_pet_member", { p_pet_id: petId, p_user_id: userId });
  if (error) return memberFailure("Failed to remove member", petId, error);
  revalidatePet(petId);
  return { ok: true };
}

/** Owner hands ownership to another member and becomes a caregiver. */
export async function transferOwnership(petId: string, userId: string): Promise<MemberActionResult> {
  if (!isUuid(petId) || !isUuid(userId)) return { ok: false, error: memberErrors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("transfer_pet_ownership", { p_pet_id: petId, p_user_id: userId });
  if (error) return memberFailure("Failed to transfer ownership", petId, error);
  revalidatePet(petId);
  return { ok: true };
}

/** Owner revokes a pending invite link. */
export async function revokeInvite(petId: string, inviteId: string): Promise<MemberActionResult> {
  if (!isUuid(petId) || !isUuid(inviteId)) return { ok: false, error: memberErrors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_pet_invite", { p_invite_id: inviteId });
  if (error) return memberFailure("Failed to revoke invite", petId, error);
  revalidatePet(petId);
  return { ok: true };
}

/** The owner of an adopted animal ends the shelter's read access (RLS allows only the owner). */
export async function endShelterAccess(petId: string): Promise<MemberActionResult> {
  if (!isUuid(petId)) return { ok: false, error: memberErrors.failed };
  const supabase = await createClient();
  const { data, error } = await supabase.from("adoptions").delete().eq("pet_id", petId).select("pet_id").maybeSingle();
  if (error || !data) return memberFailure("Failed to end the shelter's access", petId, error);
  revalidatePet(petId);
  return { ok: true };
}

/** A caregiver leaves the pet and goes back to the dashboard (another pet, or pet creation). */
export async function leavePet(petId: string): Promise<MemberActionResult> {
  if (!isUuid(petId)) return { ok: false, error: memberErrors.failed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_pet", { p_pet_id: petId });
  if (error) return memberFailure("Failed to leave pet", petId, error);
  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Owner deletes the pet. Storage RLS only reaches the pet folder while the pet row exists, so
 * the order is: document rows, then files, then the pet. A failure at any step leaves no row
 * pointing at a missing file, and retrying finishes the job because the folder is still reachable.
 * Once the document rows are gone, the error says so.
 * The pet delete cascades to the remaining records, members and invites.
 */
export async function deletePet(petId: string): Promise<MemberActionResult> {
  if (!isUuid(petId)) return { ok: false, error: memberErrors.failed };
  const supabase = await createClient();

  const { data: isOwner, error: ownerError } = await supabase.rpc("is_pet_owner", { target_pet: petId });
  if (ownerError) return memberFailure("Failed to check pet owner", petId, ownerError);
  if (!isOwner) return { ok: false, error: memberErrors.notOwner };

  // Also catches objects whose row insert failed (orphans) in the pet folder.
  const bucket = supabase.storage.from("documents");
  const listed = await listFolderPaths(petId, (offset) =>
    bucket.list(petId, { limit: FOLDER_PAGE_SIZE, offset, sortBy: { column: "name", order: "asc" } }),
  );
  if (listed.error) {
    console.error("Failed to list pet files before delete", petId, errorSummary(listed.error));
    return { ok: false, error: memberErrors.failed };
  }

  const { data: docs, error: docsError } = await supabase
    .from("documents")
    .delete()
    .eq("pet_id", petId)
    .select("storage_path");
  if (docsError) return memberFailure("Failed to delete pet documents", petId, docsError);

  const paths = [...new Set([...(docs ?? []).map((doc) => doc.storage_path), ...listed.paths])];
  for (let i = 0; i < paths.length; i += FOLDER_PAGE_SIZE) {
    const { error: removeError } = await bucket.remove(paths.slice(i, i + FOLDER_PAGE_SIZE));
    if (removeError) {
      console.error("Failed to remove pet files", petId, errorSummary(removeError));
      return deleteIncomplete();
    }
  }

  const photoError = await removePhotoFiles(supabase, petId);
  if (photoError) {
    console.error("Failed to remove pet photo", petId, errorSummary(photoError));
    return deleteIncomplete();
  }

  const { data, error } = await supabase.from("pets").delete().eq("id", petId).select("id").maybeSingle();
  if (error || !data) {
    console.error("Failed to delete pet", petId, errorSummary(error));
    return deleteIncomplete();
  }

  revalidatePath("/", "layout");
  redirect("/");
}

function deleteIncomplete(): MemberActionResult {
  revalidatePath("/", "layout");
  return { ok: false, error: memberErrors.deleteIncomplete };
}
