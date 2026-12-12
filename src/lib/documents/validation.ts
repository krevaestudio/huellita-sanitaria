export const MAX_FILE_BYTES = 25 * 1024 * 1024;

const EXTENSION_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
};

export const ALLOWED_MIME_TYPES = [...new Set(Object.values(EXTENSION_TO_MIME))];

/** Value for the file input's `accept` attribute. */
export const FILE_ACCEPT = [
  ...ALLOWED_MIME_TYPES,
  ...Object.keys(EXTENSION_TO_MIME).map((ext) => `.${ext}`),
].join(",");

export type FileValidation =
  | { ok: true; mimeType: string }
  | { ok: false; error: "type" | "size" | "empty" };

type FileLike = { name: string; type: string; size: number };

function resolveMimeType(file: FileLike): string | null {
  if (ALLOWED_MIME_TYPES.includes(file.type)) return file.type;
  // Some browsers report no type (or a generic one) for HEIC photos: trust the extension.
  if (file.type === "" || file.type === "application/octet-stream") {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    return EXTENSION_TO_MIME[ext] ?? null;
  }
  return null;
}

export function validateFile(file: FileLike): FileValidation {
  const mimeType = resolveMimeType(file);
  if (!mimeType) return { ok: false, error: "type" };
  if (file.size <= 0) return { ok: false, error: "empty" };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: "size" };
  return { ok: true, mimeType };
}
