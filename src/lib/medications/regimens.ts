import { addDays } from "./dates";

export type RegimenDates = { id: string; starts_on: string; ends_on: string | null };

export type RegimenPick<R> = { state: "current" | "upcoming"; regimen: R } | null;

export function sortRegimensNewestFirst<R extends RegimenDates>(regimens: readonly R[]): R[] {
  return [...regimens].sort((a, b) => b.starts_on.localeCompare(a.starts_on));
}

/**
 * The regimen in effect on `today` (inclusive on both ends; the latest start wins on overlap).
 * Falls back to the soonest upcoming regimen so a scheduled change is still visible.
 */
export function pickRegimen<R extends RegimenDates>(regimens: readonly R[], today: string): RegimenPick<R> {
  const sorted = sortRegimensNewestFirst(regimens);
  const current = sorted.find((r) => r.starts_on <= today && (r.ends_on === null || r.ends_on >= today));
  if (current) return { state: "current", regimen: current };
  const upcoming = sorted.filter((r) => r.starts_on > today).at(-1);
  return upcoming ? { state: "upcoming", regimen: upcoming } : null;
}

export type RegimenChangePlan =
  | { ok: true; close: { id: string; ends_on: string } | null }
  | { ok: false; error: "startNotAfterPrevious" };

/**
 * A dose change starts a new regimen on `startsOn`. The latest existing regimen must start
 * strictly before it, and is closed the day before when it would otherwise overlap.
 */
export function planRegimenChange(regimens: readonly RegimenDates[], startsOn: string): RegimenChangePlan {
  const [latest] = sortRegimensNewestFirst(regimens);
  if (!latest) return { ok: true, close: null };
  if (startsOn <= latest.starts_on) return { ok: false, error: "startNotAfterPrevious" };
  if (latest.ends_on !== null && latest.ends_on < startsOn) return { ok: true, close: null };
  return { ok: true, close: { id: latest.id, ends_on: addDays(startsOn, -1) } };
}
