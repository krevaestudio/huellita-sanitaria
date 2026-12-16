import type { Locale } from "@/lib/i18n/locale";

// One entry of the public donor list (supabase/migrations/0015_donations.sql), as entered by a
// platform admin. The checks mirror the table's, so the admin sees the reason before the database
// refuses the row.
export const MAX_DONOR_NAME_LENGTH = 80;

export type Donation = { donorName: string | null; amount: number; currency: string; donatedOn: string };
export type DonationError = "invalidAmount" | "invalidCurrency" | "invalidDate" | "nameTooLong";

// Digits with an optional decimal comma or dot; no thousands separators, so "1,234" is not guessed.
const AMOUNT = /^\d{1,10}(?:[.,]\d{1,2})?$/;
const CURRENCY = /^[A-Z]{3}$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function field(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isRealDate(value: string): boolean {
  const match = DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * Table columns for an insert or update. Only these four: created_by and created_at are set by
 * the database and admins cannot update them (column grant in 0015_donations.sql).
 */
export function toDonationRow(value: Donation) {
  return { donor_name: value.donorName, amount: value.amount, currency: value.currency, donated_on: value.donatedOn };
}

/** Donation form (`donor_name`, `amount`, `currency`, `donated_on`). A blank name means anonymous. */
export function parseDonation(data: FormData): { ok: true; value: Donation } | { ok: false; error: DonationError } {
  const name = field(data, "donor_name");
  if (name.length > MAX_DONOR_NAME_LENGTH) return { ok: false, error: "nameTooLong" };

  const rawAmount = field(data, "amount");
  if (!AMOUNT.test(rawAmount)) return { ok: false, error: "invalidAmount" };
  const amount = Number(rawAmount.replace(",", "."));
  if (!(amount > 0)) return { ok: false, error: "invalidAmount" };

  const currency = field(data, "currency").toUpperCase();
  if (!CURRENCY.test(currency)) return { ok: false, error: "invalidCurrency" };

  const donatedOn = field(data, "donated_on");
  if (!isRealDate(donatedOn)) return { ok: false, error: "invalidDate" };

  return { ok: true, value: { donorName: name || null, amount, currency, donatedOn } };
}

// Same regional conventions as the rest of the app (src/lib/studies/format.ts uses es-AR).
const INTL_LOCALES: Record<Locale, string> = { es: "es-AR", en: "en-US" };

/** Amount with its currency code, e.g. "ARS 5.000,00" (es) or "USD 10.50" (en). */
export function formatDonationAmount(amount: number, currency: string, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALES[locale], { style: "currency", currency, currencyDisplay: "code" }).format(amount);
}

/** A `date` column ("2026-12-01") as a short local date; read in UTC so it never shifts a day. */
export function formatDonationDate(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[locale], { timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
