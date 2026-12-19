/** Canonical home of Huellita Sanitaria. Kept fixed so every copy links back to the original. */
export const ORIGINAL_REPO_URL = "https://github.com/krevaestudio/huellita-sanitaria";

export const LICENSE_URL = `${ORIGINAL_REPO_URL}/blob/main/LICENSE`;

/** Returns the trimmed value when it is a valid http(s) URL, otherwise null. */
function parseHttpUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") return trimmed;
  } catch {
    // Not a URL.
  }
  return null;
}

/**
 * Source code URL of this installation (AGPL-3.0 section 13).
 * Uses the configured value (e.g. `NEXT_PUBLIC_SOURCE_URL`) when it is a valid http(s) URL,
 * otherwise falls back to the original repository.
 */
export function resolveSourceUrl(value: string | undefined): string {
  return parseHttpUrl(value) ?? ORIGINAL_REPO_URL;
}

/**
 * Optional donate link of this installation (`NEXT_PUBLIC_DONATE_URL`).
 * Null when unset or not a valid http(s) URL, so copies show no donate link unless they set their own.
 */
export function resolveDonateUrl(value: string | undefined): string | null {
  return parseHttpUrl(value);
}

/**
 * Optional CVU for donations (`NEXT_PUBLIC_DONATE_CVU`): exactly 22 digits, spaces allowed.
 * Returns the 22 digits, or null when unset or malformed.
 */
export function resolveDonateCvu(value: string | undefined): string | null {
  const digits = value?.replace(/\s+/g, "");
  return digits && /^\d{22}$/.test(digits) ? digits : null;
}

/** Optional name of the CVU holder (`NEXT_PUBLIC_DONATE_HOLDER`), trimmed, or null when empty. */
export function resolveDonateHolder(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Donations are on when there is a valid CVU or a valid donate URL. */
export function donationsEnabled(cvu: string | undefined, url: string | undefined): boolean {
  return resolveDonateCvu(cvu) !== null || resolveDonateUrl(url) !== null;
}
