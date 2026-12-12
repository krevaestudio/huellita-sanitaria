import { isUuid } from "@/lib/documents/metadata";
import { isValidIsoDate } from "@/lib/medications/dates";

export const MAX_ORDER_TEXT = 200;
export const MAX_STUDIES = 50;

export type StudyOrderInput = {
  title: string;
  studies: string[];
  requested_on: string | null;
  valid_from: string | null;
  requested_by: string | null;
  instructions: string | null;
  request_document_id: string | null;
};

export type OrderFormError = "titleRequired" | "invalidDate" | "invalidDocument";

type Parsed<T> = { ok: true; value: T } | { ok: false; error: OrderFormError };

function text(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** One study per non-empty line, trimmed and without duplicates. */
export function splitStudies(input: string): string[] {
  const studies = input
    .split(/\r?\n/)
    .map((line) => line.trim().slice(0, MAX_ORDER_TEXT))
    .filter(Boolean);
  return [...new Set(studies)].slice(0, MAX_STUDIES);
}

function optionalDate(data: FormData, key: string): string | null | undefined {
  const value = text(data, key);
  if (!value) return null;
  return isValidIsoDate(value) ? value : undefined;
}

function optionalDocument(data: FormData, key: string): string | null | undefined {
  const value = text(data, key);
  if (!value) return null;
  return isUuid(value) ? value : undefined;
}

export function parseStudyOrder(data: FormData): Parsed<StudyOrderInput> {
  const title = text(data, "title").slice(0, MAX_ORDER_TEXT);
  if (!title) return { ok: false, error: "titleRequired" };
  const requested_on = optionalDate(data, "requested_on");
  const valid_from = optionalDate(data, "valid_from");
  if (requested_on === undefined || valid_from === undefined) return { ok: false, error: "invalidDate" };
  const request_document_id = optionalDocument(data, "request_document_id");
  if (request_document_id === undefined) return { ok: false, error: "invalidDocument" };
  return {
    ok: true,
    value: {
      title,
      studies: splitStudies(text(data, "studies")),
      requested_on,
      valid_from,
      requested_by: text(data, "requested_by").slice(0, MAX_ORDER_TEXT) || null,
      instructions: text(data, "instructions") || null,
      request_document_id,
    },
  };
}

export function parseOrderCompletion(data: FormData): Parsed<{ result_document_id: string | null }> {
  const result_document_id = optionalDocument(data, "result_document_id");
  if (result_document_id === undefined) return { ok: false, error: "invalidDocument" };
  return { ok: true, value: { result_document_id } };
}
