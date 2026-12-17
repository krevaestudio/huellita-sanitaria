import { locale, type Locale } from ".";

/** Regional conventions for dates and numbers, per app language. */
export const INTL_LOCALES: Record<Locale, string> = { es: "es-AR", en: "en-US" };

/** The `Intl` locale of this install. */
export const intlLocale = INTL_LOCALES[locale];

/** Date and time in the app's language and the viewer's time zone: call it in the browser. */
export function formatLocalDateTime(value: string): string {
  return new Date(value).toLocaleString(intlLocale, { dateStyle: "medium", timeStyle: "short" });
}
