import { describe, expect, it } from "vitest";
import { t } from "@/lib/i18n";
import { confirmErrorMessage, savedMessage, warningMessage } from "./messages";

describe("extraction messages", () => {
  it("names the row and analyte of a warning when known", () => {
    const message = t.extraction.warnings.rowSkipped;
    expect(warningMessage({ code: "rowSkipped", row: 3, analyte: "Urea" })).toBe(`Fila 3 (Urea): ${message}`);
    expect(warningMessage({ code: "rowSkipped", row: 3 })).toBe(`Fila 3: ${message}`);
    expect(warningMessage({ code: "dateMissing" })).toBe(t.extraction.warnings.dateMissing);
  });

  it("prefixes row errors and pluralizes the saved count", () => {
    expect(confirmErrorMessage("valueRequired", 2)).toBe(`Fila 2: ${t.studies.errors.valueRequired}`);
    expect(savedMessage(1)).toBe(t.extraction.savedOne);
    expect(savedMessage(12)).toContain("12");
  });
});
