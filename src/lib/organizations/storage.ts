const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** Human-readable size in binary units (1 KB = 1024 B), at most one decimal. */
export function formatBytes(bytes: number, locale: string): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  let value = safe;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: unit === 0 ? 0 : 1 }).format(value);
  return `${number} ${UNITS[unit]}`;
}

/** Share of the limit already used, rounded and clamped to 0-100. */
export function storageUsagePercent(used: number, limit: number): number {
  if (!(limit > 0)) return 100;
  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
}

const UNIT_BYTES = { mb: 1024 ** 2, gb: 1024 ** 3 } as const;
const MIN_LIMIT_BYTES = 1024 ** 2;
const MAX_LIMIT_BYTES = 10 * 1024 ** 4;

/** Reads the platform admin's limit field: an amount (comma or point) in MB or GB, 1 MB to 10 TB. */
export function parseStorageLimit(
  amount: string | null | undefined,
  unit: string | null | undefined,
): { ok: true; bytes: number } | { ok: false; error: "invalidStorageLimit" } {
  const invalid = { ok: false, error: "invalidStorageLimit" } as const;
  if (unit !== "mb" && unit !== "gb") return invalid;
  const text = amount?.trim().replace(",", ".") ?? "";
  if (!/^\d+(\.\d+)?$/.test(text)) return invalid;
  const bytes = Math.round(Number(text) * UNIT_BYTES[unit]);
  if (!Number.isSafeInteger(bytes) || bytes < MIN_LIMIT_BYTES || bytes > MAX_LIMIT_BYTES) return invalid;
  return { ok: true, bytes };
}

/** Pre-fills the platform admin's limit field: whole gigabytes in GB, anything else in MB. */
export function storageLimitFields(bytes: number): { amount: string; unit: "mb" | "gb" } {
  if (bytes >= UNIT_BYTES.gb && bytes % UNIT_BYTES.gb === 0) return { amount: String(bytes / UNIT_BYTES.gb), unit: "gb" };
  return { amount: String(Math.round(bytes / UNIT_BYTES.mb)), unit: "mb" };
}
