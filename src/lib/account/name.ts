/** Same limit as account_names (see 0029_member_names.sql). */
export const MAX_NAME_LENGTH = 60;

export type NameErrorKey = "missing" | "tooLong" | "invalid" | "failed";

/** Name a person goes by with the people they share a pet with. */
export function parseAccountName(value: unknown): { ok: true; value: string } | { ok: false; error: NameErrorKey } {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (!name) return { ok: false, error: "missing" };
  // Code points, like char_length in Postgres.
  if ([...name].length > MAX_NAME_LENGTH) return { ok: false, error: "tooLong" };
  if (/\p{Cc}/u.test(name)) return { ok: false, error: "invalid" };
  return { ok: true, value: name };
}
