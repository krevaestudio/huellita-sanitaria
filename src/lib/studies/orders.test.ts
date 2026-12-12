import { describe, expect, it } from "vitest";
import { parseOrderCompletion, parseStudyOrder, splitStudies } from "./orders";

const DOC = "0f8fad5b-d9cb-469f-a165-70867728950e";
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("splitStudies", () => {
  it("keeps one trimmed study per non-empty line without duplicates", () => {
    expect(splitStudies(" Hemograma \r\n\nBioquímica\nHemograma\n  ")).toEqual(["Hemograma", "Bioquímica"]);
  });
});

describe("parseStudyOrder", () => {
  it("parses every field and turns blanks into null", () => {
    expect(
      parseStudyOrder(
        form({
          title: " Control Cushing ",
          studies: "Hemograma\nT4 libre",
          requested_on: "2026-10-01",
          valid_from: "2026-11-01",
          requested_by: " Dra. Pérez ",
          instructions: "",
          request_document_id: DOC,
        }),
      ),
    ).toEqual({
      ok: true,
      value: {
        title: "Control Cushing",
        studies: ["Hemograma", "T4 libre"],
        requested_on: "2026-10-01",
        valid_from: "2026-11-01",
        requested_by: "Dra. Pérez",
        instructions: null,
        request_document_id: DOC,
      },
    });
  });
  it("requires a title", () => {
    expect(parseStudyOrder(form({ title: " " }))).toEqual({ ok: false, error: "titleRequired" });
  });
  it("rejects invalid dates and document ids", () => {
    expect(parseStudyOrder(form({ title: "X", requested_on: "2026-02-30" }))).toEqual({ ok: false, error: "invalidDate" });
    expect(parseStudyOrder(form({ title: "X", request_document_id: "nope" }))).toEqual({ ok: false, error: "invalidDocument" });
  });
});

describe("parseOrderCompletion", () => {
  it("accepts an optional result document", () => {
    expect(parseOrderCompletion(form({ result_document_id: DOC }))).toEqual({ ok: true, value: { result_document_id: DOC } });
    expect(parseOrderCompletion(form({}))).toEqual({ ok: true, value: { result_document_id: null } });
    expect(parseOrderCompletion(form({ result_document_id: "x" }))).toEqual({ ok: false, error: "invalidDocument" });
  });
});
