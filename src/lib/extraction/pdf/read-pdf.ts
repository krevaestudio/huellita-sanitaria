import type { TextPiece } from "./layout";

// Lab reports are a few pages long; later pages and text beyond this many pieces are not read.
const MAX_PAGES = 20;
const MAX_PIECES = 20_000;

/** PDF files start with this signature (some writers put a few bytes before it). */
export function looksLikePdf(bytes: Uint8Array): boolean {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return head.includes("%PDF-");
}

/**
 * Text pieces of a PDF with their positions, read locally with pdf.js: no external service.
 * Scanned PDFs (images only) yield no pieces. Forms (XFA) and font loading are disabled.
 */
export async function readPdfText(bytes: Uint8Array): Promise<TextPiece[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({
    data: bytes,
    disableFontFace: true,
    useSystemFonts: false,
    enableXfa: false,
    stopAtErrors: false,
    verbosity: 0,
  });
  try {
    const doc = await task.promise;
    const pieces: TextPiece[] = [];
    for (let number = 1; number <= Math.min(doc.numPages, MAX_PAGES); number++) {
      const page = await doc.getPage(number);
      const content = await page.getTextContent();
      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        pieces.push({ page: number, x: item.transform[4], y: item.transform[5], width: item.width, height: item.height, text: item.str });
      }
      page.cleanup();
      if (pieces.length >= MAX_PIECES) return pieces.slice(0, MAX_PIECES);
    }
    return pieces;
  } finally {
    await task.destroy();
  }
}
