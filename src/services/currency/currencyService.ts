import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { apiRequest } from '../api/apiClient';
import { DISPLAY_CURRENCIES, type DisplayCurrency, type Rates, type RatesResponse } from './currencyTypes';

/** Older than this, a rate is no longer used and prices are shown in dollars. */
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'avealo.rates';

/** Frankfurter: free, no key, rates from central banks. The website's own source, so prices match. */
const FALLBACK_URL = `https://api.frankfurter.dev/v2/rates?base=USD&quotes=${DISPLAY_CURRENCIES.filter((code) => code !== 'USD').join(',')}`;
const FALLBACK_TIMEOUT_MS = 5000;

/** Each rate with the time it arrived, so one that goes missing still ages by itself. */
type KnownRates = Partial<Record<DisplayCurrency, { rate: number; at: number }>>;

let known: KnownRates = {};

const isRate = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

async function readSaved(): Promise<KnownRates> {
  try {
    const saved =
      Platform.OS === 'web' ? window.localStorage.getItem(STORAGE_KEY) : await SecureStore.getItemAsync(STORAGE_KEY);
    const parsed = JSON.parse(saved ?? '{}') as KnownRates;
    const rates: KnownRates = {};
    for (const code of DISPLAY_CURRENCIES) {
      const entry = parsed[code];
      if (isRate(entry?.rate) && typeof entry.at === 'number') rates[code] = entry;
    }
    return rates;
  } catch {
    return {};
  }
}

async function save(rates: KnownRates) {
  const value = JSON.stringify(rates);
  try {
    if (Platform.OS === 'web') window.localStorage.setItem(STORAGE_KEY, value);
    else await SecureStore.setItemAsync(STORAGE_KEY, value);
  } catch {
    // Saving is best-effort: the rates are fetched again at the next start.
  }
}

const isComplete = (rates: Rates) => DISPLAY_CURRENCIES.every((code) => code === 'USD' || isRate(rates[code]));

/** GET /currency/rates/ — public. */
async function ratesFromAvealo(): Promise<Rates> {
  const answer = await apiRequest<RatesResponse>('/currency/rates/');
  return answer?.base === 'USD' ? (answer.rates ?? {}) : {};
}

/** A plain request to another company's service: no session, cookies or customer details. */
async function ratesFromFrankfurter(): Promise<Rates> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FALLBACK_TIMEOUT_MS);
  try {
    const response = await fetch(FALLBACK_URL, { credentials: 'omit', signal: controller.signal });
    if (!response.ok) throw new Error(`Exchange rates: HTTP ${response.status}`);
    const rows = (await response.json()) as { base: string; quote: DisplayCurrency; rate: number }[];
    return Object.fromEntries(rows.filter((row) => row.base === 'USD').map((row) => [row.quote, row.rate]));
  } finally {
    clearTimeout(timer);
  }
}

/** Exchange rates, for display only: customers always pay in US dollars. */
export const currencyService = {
  /** The last known rates that are at most 3 days old. Dollars always work. */
  usableRates(now = Date.now()): Rates {
    const rates: Rates = { USD: 1 };
    for (const code of DISPLAY_CURRENCIES) {
      const entry = known[code];
      // A time in the future means the phone's clock was changed: don't trust it.
      if (code !== 'USD' && entry && entry.at <= now && now - entry.at < MAX_AGE_MS) rates[code] = entry.rate;
    }
    return rates;
  },

  /** Loads the rates saved on this device; call once at app start. */
  async restore() {
    // Anything fetched meanwhile is newer.
    known = { ...(await readSaved()), ...known };
  },

  /** From Avealo, else from Frankfurter. A currency missing from both keeps its last known rate. */
  async refresh() {
    let rates = await ratesFromAvealo().catch((): Rates => ({}));
    if (!isComplete(rates)) rates = { ...(await ratesFromFrankfurter()), ...rates };
    const at = Date.now();
    const next = { ...known };
    for (const code of DISPLAY_CURRENCIES) {
      const rate = rates[code];
      if (isRate(rate)) next[code] = { rate, at };
    }
    known = next;
    await save(next);
  },
};
