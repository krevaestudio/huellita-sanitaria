export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

/** Maps a configured locale (e.g. `NEXT_PUBLIC_APP_LOCALE`) to a supported one, falling back to Spanish. */
export function resolveLocale(value: string | undefined): Locale {
  const normalized = value?.trim().toLowerCase();
  return LOCALES.find((locale) => locale === normalized) ?? DEFAULT_LOCALE;
}
