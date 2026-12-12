/** Canonical home of Huellita Sanitaria. Kept fixed so every copy links back to the original. */
export const ORIGINAL_REPO_URL = "https://github.com/krevaestudio/huellita-sanitaria";

export const LICENSE_URL = `${ORIGINAL_REPO_URL}/blob/main/LICENSE`;

/**
 * Source code URL of this installation (AGPL-3.0 section 13).
 * Uses the configured value (e.g. `NEXT_PUBLIC_SOURCE_URL`) when it is a valid http(s) URL,
 * otherwise falls back to the original repository.
 */
export function resolveSourceUrl(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return ORIGINAL_REPO_URL;

  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") return trimmed;
  } catch {
    // Not a URL: fall through to the original repository.
  }
  return ORIGINAL_REPO_URL;
}
