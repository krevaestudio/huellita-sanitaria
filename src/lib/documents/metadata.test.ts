import { describe, expect, it } from "vitest";
import { filenameFromStoragePath, formatUploadedAt, isDocumentKind, isUuid, parseMetadata } from "./metadata";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("isDocumentKind", () => {
  it("accepts enum values only", () => {
    expect(isDocumentKind("lab_result")).toBe(true);
    expect(isDocumentKind("nope")).toBe(false);
    expect(isDocumentKind(undefined)).toBe(false);
  });
});

describe("parseMetadata", () => {
  it("trims fields and turns blanks into null", () => {
    const result = parseMetadata(
      form({ kind: "prescription", title: "  Receta  ", document_date: "", issuer: " ", notes: " ok " }),
    );
    expect(result).toEqual({
      ok: true,
      value: { kind: "prescription", title: "Receta", document_date: null, issuer: null, notes: "ok" },
    });
  });

  it("requires a title", () => {
    expect(parseMetadata(form({ kind: "other", title: "   " }))).toEqual({ ok: false, error: "titleRequired" });
  });

  it("rejects unknown kinds and malformed dates", () => {
    expect(parseMetadata(form({ kind: "x", title: "a" }))).toEqual({ ok: false, error: "invalidKind" });
    expect(parseMetadata(form({ kind: "other", title: "a", document_date: "2024-13-40" }))).toEqual({
      ok: false,
      error: "invalidDate",
    });
  });

  it("accepts a valid ISO date", () => {
    const result = parseMetadata(form({ kind: "other", title: "a", document_date: "2024-02-29" }));
    expect(result.ok && result.value.document_date).toBe("2024-02-29");
  });
});

describe("isUuid / filenameFromStoragePath", () => {
  const id = "0b9c5c7e-3f1a-4c2b-9d8e-1a2b3c4d5e6f";
  it("validates uuids", () => {
    expect(isUuid(id)).toBe(true);
    expect(isUuid("../etc")).toBe(false);
  });
  it("strips the pet folder and unique prefix", () => {
    expect(filenameFromStoragePath(`pet/${id}-receta.pdf`)).toBe("receta.pdf");
  });
});

describe("formatUploadedAt (Buenos Aires, UTC-3)", () => {
  it("uses the home calendar date, not the UTC one", () => {
    // 00:16 UTC on the 13th is 21:16 on the 12th in Buenos Aires.
    expect(formatUploadedAt("2026-12-13T00:16:07.608Z")).toBe("12/12/2026");
  });

  it("keeps the same date when UTC and home dates match", () => {
    expect(formatUploadedAt("2026-12-12T15:00:00+00:00")).toBe("12/12/2026");
  });
});
