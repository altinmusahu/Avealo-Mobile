/**
 * The currencies prices can be shown in (../Avealo/lib/currency.ts). Plans are
 * priced and paid in US dollars; the others are a conversion, for display.
 */
export const DISPLAY_CURRENCIES = ['EUR', 'USD', 'CHF'] as const;
export type DisplayCurrency = (typeof DISPLAY_CURRENCIES)[number];
export const DEFAULT_CURRENCY: DisplayCurrency = 'EUR';

/** What one US dollar is worth. A currency without a usable rate is left out. */
export type Rates = Partial<Record<DisplayCurrency, number>>;

/** GET /currency/rates/ */
export type RatesResponse = { base: 'USD'; rates: Rates };

export const isDisplayCurrency = (value: unknown): value is DisplayCurrency =>
  DISPLAY_CURRENCIES.some((code) => code === value);

/** An account's currency. Values no longer offered, such as an old "GBP", become euros. */
export const toDisplayCurrency = (value: string | null | undefined): DisplayCurrency =>
  isDisplayCurrency(value) ? value : DEFAULT_CURRENCY;
