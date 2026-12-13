import { describe, expect, it } from "vitest";
import { makePdf } from "./make-pdf.test-helper";
import { looksLikePdf, readPdfText } from "./read-pdf";

describe("readPdfText", () => {
  it("returns each printed text with its page and position", async () => {
    const pieces = await readPdfText(makePdf([[11, 600, "Urea"], [250, 600, "31"]]));
    expect(pieces.map(({ page, x, y, text }) => ({ page, x, y, text }))).toEqual([
      { page: 1, x: 11, y: 600, text: "Urea" },
      { page: 1, x: 250, y: 600, text: "31" },
    ]);
    expect(pieces.every((piece) => piece.width > 0)).toBe(true);
  });

  it("rejects bytes that are not a PDF", async () => {
    await expect(readPdfText(new TextEncoder().encode("not a pdf"))).rejects.toThrow();
  });
});

describe("looksLikePdf", () => {
  it("accepts the PDF signature and rejects other files", () => {
    expect(looksLikePdf(makePdf([]))).toBe(true);
    expect(looksLikePdf(new TextEncoder().encode("\x89PNG\r\n"))).toBe(false);
  });
});
