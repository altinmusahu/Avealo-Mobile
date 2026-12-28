import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { formatMoney, useI18n } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import { currencyService } from '@/services/currency/currencyService';
import { toDisplayCurrency, type DisplayCurrency, type Rates } from '@/services/currency/currencyTypes';
import { useSession } from './session';

const REFRESH_MS = 10 * 60 * 1000;
/** How often to look whether the rates are due, and the least time between two requests. */
const CHECK_MS = 60 * 1000;

type CurrencyContextValue = {
  /** The customer's choice (Preferences → Currency). */
  chosen: DisplayCurrency;
  /** What prices are shown in: the choice, or USD while its exchange rate isn't known. */
  currency: DisplayCurrency;
  /** US cents → a price in `currency`. For catalogue and top-up prices, never for past orders. */
  price: (usdMinor: number) => string;
  /** US cents → the exact dollar amount the customer is charged. */
  usdPrice: (usdMinor: number) => string;
  /** Saves the choice to the account. Every price follows at once, and goes back if saving fails (rejects). */
  choose: (currency: DisplayCurrency) => Promise<void>;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

/** The exchange rates, loaded at start and kept fresh while the app is in front. */
function useRates(): Rates {
  const [rates, setRates] = useState<Rates>({ USD: 1 });

  useEffect(() => {
    let mounted = true;
    let fetchedAt = -Infinity;
    let triedAt = -Infinity;

    async function refresh() {
      triedAt = Date.now();
      try {
        await currencyService.refresh();
        fetchedAt = Date.now();
      } catch {
        // Offline or an outage: the last known rates stay until they're too old.
      }
      if (mounted) setRates(currencyService.usableRates());
    }

    const timer = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      if (Date.now() - fetchedAt >= REFRESH_MS) refresh();
    }, CHECK_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - triedAt >= CHECK_MS) refresh();
    });

    currencyService.restore().then(() => {
      if (mounted) setRates(currencyService.usableRates());
      refresh();
    });

    return () => {
      mounted = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return rates;
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { user, updateUser } = useSession();
  const { locale } = useI18n();
  const rates = useRates();
  /** Picked but not yet saved to the account. */
  const [pending, setPending] = useState<DisplayCurrency | null>(null);

  const chosen = pending ?? toDisplayCurrency(user?.preferredCurrency);
  const rate = rates[chosen];
  const currency = rate ? chosen : 'USD';
  // "$" alone could be read as the chosen currency, so a fallback says "USD 4.20".
  const display = currency === chosen ? 'narrowSymbol' : 'code';

  const value: CurrencyContextValue = {
    chosen,
    currency,
    price: (usdMinor) => formatMoney(Math.round(usdMinor * (rate ?? 1)), currency, locale, display),
    usdPrice: (usdMinor) => formatMoney(usdMinor, 'USD', locale),
    choose: async (next) => {
      setPending(next);
      try {
        updateUser(await accountService.updateProfile({ preferredCurrency: next }));
      } finally {
        setPending(null);
      }
    },
  };

  return <CurrencyContext value={value}>{children}</CurrencyContext>;
}

export function useCurrency() {
  const ctx = use(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used inside <CurrencyProvider>');
  return ctx;
}
