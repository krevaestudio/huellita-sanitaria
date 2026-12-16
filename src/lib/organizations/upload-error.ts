/**
 * True when a Storage upload failed because of the organization quota (0017). The trigger raises
 * `organization_storage_full` (SQLSTATE 54000), which the Storage API reports as HTTP 500 with a
 * message containing "database error, code: 54000". A refused path (`invalid_storage_path`) is not
 * a quota problem and keeps the generic upload error.
 */
export function isOrganizationStorageError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const message = (error as { message?: unknown }).message;
  if (typeof message !== "string") return false;
  return message.includes("code: 54000") || message.includes("organization_storage_full");
}
