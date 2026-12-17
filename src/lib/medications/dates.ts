import { resolveTimeZone } from "@/lib/config/time-zone";
import { intlLocale } from "@/lib/i18n/intl";

// Date helpers pinned to the pet's home time zone, independent of the server's zone.
// Configure it with `NEXT_PUBLIC_APP_TIME_ZONE` (defaults to America/Argentina/Buenos_Aires).
export const TIME_ZONE = resolveTimeZone(process.env.NEXT_PUBLIC_APP_TIME_ZONE);

const todayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Local calendar date (`YYYY-MM-DD`) in the home time zone; used to pick the current regimen. */
export function todayIn(now: Date): string {
  const parts: Record<string, string> = {};
  for (const part of todayFormatter.formatToParts(now)) parts[part.type] = part.value;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const dateFormatter = new Intl.DateTimeFormat(intlLocale, {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

/** Format a `YYYY-MM-DD` column value without shifting it across time zones. */
export function formatDate(date: string): string {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`));
}
