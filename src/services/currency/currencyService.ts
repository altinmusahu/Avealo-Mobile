import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { apiRequest } from '../api/apiClient';
import { DISPLAY_CURRENCIES, type DisplayCurrency, type Rates, type RatesResponse } from './currencyTypes';

/** Older than this, a rate is no longer used and prices are shown in dollars. */
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'avealo.rates';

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

  /** GET /currency/rates/ — public. A currency missing from the answer keeps its last known rate. */
  async refresh() {
    const answer = await apiRequest<RatesResponse>('/currency/rates/');
    const at = Date.now();
    const next = { ...known };
    if (answer?.base === 'USD') {
      for (const code of DISPLAY_CURRENCIES) {
        const rate = answer.rates?.[code];
        if (isRate(rate)) next[code] = { rate, at };
      }
    }
    known = next;
    await save(next);
  },
};
