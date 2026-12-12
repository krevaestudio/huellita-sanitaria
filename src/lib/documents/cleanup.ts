import { isUuid } from "./metadata";

/**
 * Whether createDocument may delete a rejected upload. The path comes from the browser, so the
 * server only cleans up what this upload could have created: a single file directly inside the
 * pet's folder that no document row references. `referenced` is null when that check failed;
 * then nothing is deleted (a leftover object is harmless, a deleted document file is not).
 */
export function canRemoveRejectedUpload(petId: string, storagePath: string, referenced: boolean | null): boolean {
  if (referenced !== false || !isUuid(petId)) return false;
  const prefix = `${petId}/`;
  if (!storagePath.startsWith(prefix)) return false;
  const fileName = storagePath.slice(prefix.length);
  return fileName !== "" && fileName !== "." && fileName !== ".." && !fileName.includes("/");
}

/** Postgres unique violation: the path already belongs to another document row. */
export function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}
