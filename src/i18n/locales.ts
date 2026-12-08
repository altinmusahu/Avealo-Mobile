/**
 * The app's languages: the same list the backend accepts for `user.locale`
 * (../Avealo/lib/i18n/config.ts → LOCALES). To add one, add its code here,
 * its LOCALE_META entry and src/i18n/messages/<code>.ts; TypeScript then
 * reports every missing translation.
 */
export const LOCALES = ['en', 'de', 'fr', 'it', 'es'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_META: Record<Locale, { nativeName: string; intl: string }> = {
  en: { nativeName: 'English', intl: 'en-GB' },
  de: { nativeName: 'Deutsch', intl: 'de-DE' },
  fr: { nativeName: 'Français', intl: 'fr-FR' },
  it: { nativeName: 'Italiano', intl: 'it-IT' },
  es: { nativeName: 'Español', intl: 'es-ES' },
};

/** "de", "de-CH" or "DE_ch" → "de"; anything unsupported → null. */
export function toLocale(value: string | null | undefined): Locale | null {
  const code = value?.split(/[-_]/)[0]?.toLowerCase();
  return LOCALES.find((locale) => locale === code) ?? null;
}

/** The phone's language if the app has it, else English. */
export function deviceLocale(): Locale {
  try {
    return toLocale(Intl.DateTimeFormat().resolvedOptions().locale) ?? DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}
