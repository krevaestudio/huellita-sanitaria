import { en, type Dictionary } from "./en";
import { es, type Translation } from "./es";
import { resolveLocale, type Locale } from "./locale";

export type { Locale } from "./locale";

// Chosen per deployment; `NEXT_PUBLIC_` values are inlined at build time.
export const locale: Locale = resolveLocale(process.env.NEXT_PUBLIC_APP_LOCALE);

const dictionaries = { es, en } as const;

/** UI strings for the configured locale. */
export const t: Translation<Dictionary> = dictionaries[locale];
