/** Bytes needed from the start of a file to recognize every allowed type. */
export const SIGNATURE_BYTES = 16;

const HEIC_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis"]);
const HEIF_BRANDS = new Set(["mif1", "msf1", "heif"]);

function ascii(bytes: Uint8Array, start: number, length: number): string {
  if (bytes.length < start + length) return "";
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function startsWith(bytes: Uint8Array, prefix: readonly number[]): boolean {
  return bytes.length >= prefix.length && prefix.every((value, i) => bytes[i] === value);
}

/**
 * Type of a file from its first bytes (magic numbers), limited to the types the documents
 * bucket accepts. Returns null for anything else.
 */
export function sniffMimeType(bytes: Uint8Array): string | null {
  if (ascii(bytes, 0, 5) === "%PDF-") return "application/pdf";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "image/webp";
  if (ascii(bytes, 4, 4) === "ftyp") {
    const brand = ascii(bytes, 8, 4);
    if (HEIC_BRANDS.has(brand)) return "image/heic";
    if (HEIF_BRANDS.has(brand)) return "image/heif";
  }
  return null;
}

const family = (type: string) => (type === "image/heif" ? "image/heic" : type);

/** True when the content's signature matches the declared MIME type (HEIC and HEIF are one family). */
export function matchesSignature(bytes: Uint8Array, declared: string): boolean {
  const detected = sniffMimeType(bytes);
  return detected !== null && family(detected) === family(declared);
}
