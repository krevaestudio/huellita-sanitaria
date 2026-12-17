import { intlLocale } from "@/lib/i18n/intl";

const numberFormatter = new Intl.NumberFormat(intlLocale, { useGrouping: false, maximumFractionDigits: 6 });

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

type ValueFields = { value_numeric: number | null; value_text: string | null; unit: string | null };
type ReferenceFields = { ref_low: number | null; ref_high: number | null; ref_text: string | null };

/** "357 U/l", "Negativo" or "—". */
export function formatValue(row: ValueFields): string {
  const value = row.value_numeric !== null ? formatNumber(row.value_numeric) : row.value_text;
  if (!value) return "—";
  return row.unit ? `${value} ${row.unit}` : value;
}

/** The reference as printed when available, otherwise the numeric limits. */
export function formatReference(row: ReferenceFields): string {
  if (row.ref_text) return row.ref_text;
  if (row.ref_low !== null && row.ref_high !== null) return `${formatNumber(row.ref_low)}–${formatNumber(row.ref_high)}`;
  if (row.ref_low !== null) return `≥ ${formatNumber(row.ref_low)}`;
  if (row.ref_high !== null) return `≤ ${formatNumber(row.ref_high)}`;
  return "—";
}

/** "+329", "−0,3" or "0", with a real minus sign. */
export function formatSigned(value: number): string {
  if (value > 0) return `+${formatNumber(value)}`;
  if (value < 0) return `−${formatNumber(-value)}`;
  return formatNumber(0);
}

/** "629" plus " (+42 %)" when a percentage is known. */
export function withPercent(amount: string, percent: number | null): string {
  return percent === null ? amount : `${amount} (${formatSigned(percent)} %)`;
}
