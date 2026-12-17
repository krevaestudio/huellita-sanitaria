import { intlLocale } from "@/lib/i18n/intl";
import type { Enums } from "@/lib/supabase/database.types";
import { todayIn } from "@/lib/medications/dates";

export type DocumentKind = Enums<"document_kind">;

export const DOCUMENT_KINDS = [
  "lab_result",
  "imaging",
  "prescription",
  "consultation",
  "study_request",
  "clinical_history",
  "certificate",
  "other",
] as const satisfies readonly DocumentKind[];

export const MAX_TITLE_LENGTH = 200;

export function isDocumentKind(value: unknown): value is DocumentKind {
  return typeof value === "string" && (DOCUMENT_KINDS as readonly string[]).includes(value);
}

export type DocumentMetadata = {
  kind: DocumentKind;
  title: string;
  document_date: string | null;
  issuer: string | null;
  notes: string | null;
};

export type MetadataError = "titleRequired" | "invalidKind" | "invalidDate";

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Validate the editable document fields shared by the upload and edit forms. */
export function parseMetadata(
  data: FormData,
): { ok: true; value: DocumentMetadata } | { ok: false; error: MetadataError } {
  const kind = text(data, "kind");
  const title = text(data, "title").slice(0, MAX_TITLE_LENGTH);
  const date = text(data, "document_date");

  if (!isDocumentKind(kind)) return { ok: false, error: "invalidKind" };
  if (!title) return { ok: false, error: "titleRequired" };
  if (date && !isValidIsoDate(date)) return { ok: false, error: "invalidDate" };

  return {
    ok: true,
    value: {
      kind,
      title,
      document_date: date || null,
      issuer: text(data, "issuer") || null,
      notes: text(data, "notes") || null,
    },
  };
}

const dateFormatter = new Intl.DateTimeFormat(intlLocale, {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

/** Format a `YYYY-MM-DD` column value without shifting it across time zones. */
export function formatDocumentDate(value: string): string {
  return dateFormatter.format(new Date(`${value}T00:00:00Z`));
}

/** Format a timestamp (e.g. `created_at`) as its calendar date in the app's home time zone. */
export function formatUploadedAt(timestamp: string): string {
  return formatDocumentDate(todayIn(new Date(timestamp)));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/** Original (sanitized) filename from a `<pet_id>/<uuid>-<filename>` storage path. */
export function filenameFromStoragePath(path: string): string {
  const last = path.split("/").pop() ?? path;
  return last.replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i, "");
}
