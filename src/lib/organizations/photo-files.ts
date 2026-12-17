import type { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "./public-animals";

/**
 * Deletes the photo files of an animal that was adopted or is about to be deleted; only the
 * Storage API can do it. Returns the error, if any.
 */
export async function removePhotoFiles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  petId: string,
): Promise<{ message?: string } | null> {
  const bucket = supabase.storage.from(PHOTO_BUCKET);
  // The database allows 3 files per animal: one page lists them all.
  const { data: files, error } = await bucket.list(petId);
  if (error || files.length === 0) return error;
  return (await bucket.remove(files.map((file) => `${petId}/${file.name}`))).error;
}
