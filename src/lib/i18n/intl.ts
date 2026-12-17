import { locale, type Locale } from ".";

/** Regional conventions for dates and numbers, per app language. */
export const INTL_LOCALES: Record<Locale, string> = { es: "es-AR", en: "en-US" };

/** The `Intl` locale of this install. */
export const intlLocale = INTL_LOCALES[locale];
