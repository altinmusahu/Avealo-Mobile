import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { SITE_URL } from '@/config/env';
import { DEFAULT_LOCALE, deviceLocale, LOCALE_META, type Locale, toLocale } from './locales';
import { de } from './messages/de';
import { en, type Messages } from './messages/en';
import { es } from './messages/es';
import { fr } from './messages/fr';
import { it } from './messages/it';

export { LOCALE_META, LOCALES, toLocale, type Locale } from './locales';
export type { Messages } from './messages/en';

const MESSAGES: Record<Locale, Messages> = { en, de, fr, it, es };

/**
 * Which language the app shows:
 *   signed in  → the account's language (user.locale), kept in sync by the session
 *   signed out → the last language used on this device, else the phone's language
 * The choice is remembered so the welcome and login screens keep it after signing out.
 */
let current: Locale = deviceLocale();
const listeners = new Set<() => void>();

const STORAGE_KEY = 'avealo.locale';

function save(locale: Locale) {
  if (Platform.OS === 'web') {
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Private mode or storage disabled: the language just isn't remembered.
    }
    return;
  }
  SecureStore.setItemAsync(STORAGE_KEY, locale).catch(() => undefined);
}

/** Restores the language saved on this device; call once at app start. */
export async function restoreLocale() {
  let saved: string | null = null;
  try {
    saved =
      Platform.OS === 'web'
        ? window.localStorage.getItem(STORAGE_KEY)
        : await SecureStore.getItemAsync(STORAGE_KEY);
  } catch {
    saved = null;
  }
  const locale = toLocale(saved);
  if (locale && locale !== current) {
    current = locale;
    listeners.forEach((listener) => listener());
  }
}

/** Switches the whole app's language. Unsupported values are ignored. */
export function setAppLocale(value: string | null | undefined) {
  const locale = toLocale(value);
  if (!locale) return;
  save(locale);
  if (locale === current) return;
  current = locale;
  listeners.forEach((listener) => listener());
}

export const getLocale = () => current;

/** The current language's texts, for code outside React (API client, error helpers). */
export const getMessages = (): Messages => MESSAGES[current];

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The current language's texts and its Intl tag. Components re-render when
 * the language changes.
 */
export function useI18n() {
  const locale = useSyncExternalStore(subscribe, getLocale, getLocale);
  return { t: MESSAGES[locale], locale, intl: LOCALE_META[locale].intl };
}

/** A page on avealo.com in the app's language ("/faq/" → "/de/faq/"), as the website's localizePath does. */
export function siteUrl(path: string, locale: Locale = current) {
  return `${SITE_URL}${locale === DEFAULT_LOCALE ? '' : `/${locale}`}${path}`;
}

// ─── Formatting ───────────────────────────────────────────────────────────────

const intlTag = (locale: Locale = current) => LOCALE_META[locale].intl;

export function formatDate(iso: string, locale?: Locale) {
  return new Date(iso).toLocaleDateString(intlTag(locale), { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMonthYear(iso: string, locale?: Locale) {
  return new Date(iso).toLocaleDateString(intlTag(locale), { month: 'long', year: 'numeric' });
}

type CurrencyDisplay = 'narrowSymbol' | 'code';

/** "$4.50" / "4,50 $" rather than en-GB's "US$4.50". */
function currencyFormat(currency: string, locale: Locale | undefined, currencyDisplay: CurrencyDisplay) {
  try {
    return new Intl.NumberFormat(intlTag(locale), { style: 'currency', currency, currencyDisplay });
  } catch {
    // Engines without narrowSymbol.
    return new Intl.NumberFormat(intlTag(locale), { style: 'currency', currency });
  }
}

/** Amounts in minor units (cents) with their ISO currency. "code" writes "USD 4.50" instead of "$4.50". */
export function formatMoney(
  minor: number,
  currency: string,
  locale?: Locale,
  currencyDisplay: CurrencyDisplay = 'narrowSymbol',
) {
  try {
    return currencyFormat(currency, locale, currencyDisplay).format(minor / 100);
  } catch {
    return `${currency} ${(minor / 100).toFixed(2)}`;
  }
}

/** 100 → "100 MB", 1536 → "1.5 GB" ("1,5 Go" in French). */
export function formatData(mb: number, locale: Locale = current) {
  const t = MESSAGES[locale].catalogue;
  if (mb < 1024) return t.mb(Math.round(mb));
  return t.gb(new Intl.NumberFormat(intlTag(locale), { maximumFractionDigits: 1 }).format(mb / 1024));
}
