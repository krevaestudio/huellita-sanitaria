import type { createClient } from "@/lib/supabase/server";
import { PHOTO_BUCKET } from "./public-animals";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type StorageFailure = { message?: string } | null;

const ATTEMPTS = 3;
const RETRY_DELAY_MS = 200;

async function removeOnce(supabase: Supabase, petId: string): Promise<StorageFailure> {
  const bucket = supabase.storage.from(PHOTO_BUCKET);
  // The database allows 3 files per animal: one page lists them all.
  const { data: files, error } = await bucket.list(petId);
  if (error || files.length === 0) return error;
  return (await bucket.remove(files.map((file) => `${petId}/${file.name}`))).error;
}

/**
 * Deletes the photo files of an animal; only the Storage API can do it. They are public, and after
 * an adoption nobody has a button to delete them, so a passing failure is tried again. Returns the
 * last error, if any.
 */
export async function removePhotoFiles(supabase: Supabase, petId: string): Promise<StorageFailure> {
  let error = await removeOnce(supabase, petId);
  for (let attempt = 1; error && attempt < ATTEMPTS; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    error = await removeOnce(supabase, petId);
  }
  return error;
}
