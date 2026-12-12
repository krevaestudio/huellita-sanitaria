// Error messages and details from Supabase can carry personal data: Postgres "Failing row contains
// (...)" details, storage paths with file names, emails. Logs keep only machine-readable fields.
const SAFE_TOKEN = /^[A-Za-z0-9_.-]{1,64}$/;

function safeToken(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" && SAFE_TOKEN.test(value) ? value : null;
}

/** "code=… name=… status=… digest=…" (digest: server error id from Next.js) for an error, without its message, details or hint. */
export function errorSummary(error: unknown): string {
  if (typeof error !== "object" || error === null) return "unknown error";
  const fields = error as Record<string, unknown>;
  const parts: string[] = [];
  for (const key of ["code", "name", "status", "digest"] as const) {
    const value = safeToken(fields[key]);
    if (value !== null) parts.push(`${key}=${value}`);
  }
  return parts.length > 0 ? parts.join(" ") : "unknown error";
}
