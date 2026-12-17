"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { organizationErrorKey } from "@/lib/organizations/errors";
import { removePhotoFiles } from "@/lib/organizations/photo-files";
import { PHOTO_BUCKET, parseListing } from "@/lib/organizations/public-animals";
import { isImagePath } from "@/lib/organizations/public-images";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../medicacion/actions";
import type { MemberActionResult } from "./actions";

// How an organization's animal appears on its public page. The database functions check that the
// caller is on the organization's team and refuse a personal pet (0026).
const p = t.pets.publicPage;

/** Saves the public text and whether the animal appears. */
export async function saveListing(petId: string, formData: FormData): Promise<ActionResult> {
  if (!isUuid(petId)) return { ok: false, error: t.pets.errors.saveFailed };
  const parsed = parseListing(formData);
  if (!parsed.ok) return { ok: false, error: p[parsed.error] };
  const { description, published } = parsed.value;
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_pet_listing", { p_pet: petId, p_description: description, p_published: published });
  if (error) {
    if (organizationErrorKey(error.message) === "notApproved") return { ok: false, error: p.notApproved };
    console.error("Failed to save the public listing of an animal", petId, errorSummary(error));
    return { ok: false, error: t.pets.errors.saveFailed };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: published ? p.savedShown : p.savedHidden };
}

/**
 * Uses a file the browser already uploaded as the photo, then deletes the one it replaces. After an
 * error the new file stays, as with the banner (see setBanner).
 */
export async function setAnimalPhoto(petId: string, path: string): Promise<MemberActionResult> {
  if (!isUuid(petId) || !isImagePath(petId, path)) return { ok: false, error: p.photo.failed };
  const supabase = await createClient();
  const { data: previous, error } = await supabase.rpc("set_pet_photo", { p_pet: petId, p_path: path });
  if (error) {
    console.error("Failed to set the photo of an animal", petId, errorSummary(error));
    return { ok: false, error: p.photo.failed };
  }
  if (previous) {
    const { error: removeError } = await supabase.storage.from(PHOTO_BUCKET).remove([previous]);
    if (removeError) console.error("Failed to delete a replaced photo", petId, errorSummary(removeError));
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Deletes the photo. The files go first: they are public, so if one cannot be deleted the team has to
 * know, and the photo stays in place to try again.
 */
export async function removeAnimalPhoto(petId: string): Promise<MemberActionResult> {
  if (!isUuid(petId)) return { ok: false, error: p.photo.removeFailed };
  const supabase = await createClient();
  const error =
    (await removePhotoFiles(supabase, petId)) ?? (await supabase.rpc("set_pet_photo", { p_pet: petId, p_path: null })).error;
  if (error) {
    console.error("Failed to remove the photo of an animal", petId, errorSummary(error));
    return { ok: false, error: p.photo.removeFailed };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
