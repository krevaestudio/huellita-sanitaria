/** Home time zone used when `NEXT_PUBLIC_APP_TIME_ZONE` is unset or invalid. */
export const DEFAULT_TIME_ZONE = "America/Argentina/Buenos_Aires";

/**
 * Resolve the app's home time zone from a configured value (e.g. `NEXT_PUBLIC_APP_TIME_ZONE`).
 * Accepts any IANA zone the runtime's `Intl` supports; anything else falls back to the default.
 */
export function resolveTimeZone(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return DEFAULT_TIME_ZONE;

  try {
    new Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return trimmed;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}
