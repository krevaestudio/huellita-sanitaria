const MAX_FILENAME_LENGTH = 100;
const FALLBACK_NAME = "file";

function splitExtension(name: string): [base: string, ext: string] {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return [name, ""];
  const ext = name.slice(dot + 1).toLowerCase();
  return /^[a-z0-9]{1,10}$/.test(ext) ? [name.slice(0, dot), ext] : [name, ""];
}

function stripAccents(value: string): string {
  return value.normalize("NFKD").replace(/[̀-ͯ]/g, "");
}

/**
 * Turn a user-supplied filename into a safe single storage path segment:
 * ASCII lowercase, no separators or traversal, never hidden or empty.
 */
export function sanitizeFilename(input: string): string {
  const joined = input
    .split(/[\\/]+/)
    .filter((segment) => segment !== "" && segment !== "." && segment !== "..")
    .join("-");

  const [rawBase, ext] = splitExtension(stripAccents(joined));
  const maxBase = MAX_FILENAME_LENGTH - (ext ? ext.length + 1 : 0);

  const base =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      // Collapse runs of separators: any dash wins over underscores.
      .replace(/[-_]{2,}/g, (run) => (run.includes("-") ? "-" : "_"))
      .replace(/^[-_]+|[-_]+$/g, "")
      .slice(0, maxBase)
      .replace(/[-_]+$/, "") || FALLBACK_NAME;

  return ext ? `${base}.${ext}` : base;
}

/** Storage RLS requires the pet id as the first path segment. */
export function buildStoragePath(petId: string, uniqueId: string, filename: string): string {
  return `${petId}/${uniqueId}-${sanitizeFilename(filename)}`;
}

/** Human-friendly default title derived from the original filename. */
export function titleFromFilename(filename: string): string {
  const name = filename.split(/[\\/]/).pop() ?? "";
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  return base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || name;
}
