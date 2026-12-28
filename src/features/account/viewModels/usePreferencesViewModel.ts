import { useState } from 'react';
import { getMessages, setAppLocale, toLocale, type Locale } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import type { DisplayCurrency } from '@/services/currency/currencyTypes';
import { useCurrency } from '@/state/currency';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useNotice } from '../components/Notice';

/** Language and currency: each saves as soon as it's picked, and rolls back if the save fails. */
export function usePreferencesViewModel() {
  const { user, updateUser } = useSession();
  const { chosen, currency, choose } = useCurrency();
  /** The language picked but not yet confirmed by the server. */
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  const [saving, setSaving] = useState(false);
  const { notice, show } = useNotice();

  async function setLocale(value: Locale) {
    if (!user || saving || user.locale === value) return;
    setSaving(true);
    setPendingLocale(value);
    // The app switches language at once; the account follows.
    setAppLocale(value);
    try {
      updateUser(await accountService.updateProfile({ locale: value }));
      // Read at call time, so the message is in the language just picked.
      show(getMessages().preferences.languageSaved);
    } catch (err) {
      setAppLocale(user.locale);
      show(errorMessage(err), 'error');
    } finally {
      setPendingLocale(null);
      setSaving(false);
    }
  }

  async function setCurrency(value: DisplayCurrency) {
    // Compared with the saved value, so an old "GBP" account can really save EUR.
    if (!user || saving || user.preferredCurrency === value) return;
    setSaving(true);
    try {
      await choose(value);
      show(getMessages().preferences.currencySaved);
    } catch (err) {
      show(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  return {
    /** Unknown or old values ("sq") show as English, like the server's default. */
    locale: pendingLocale ?? toLocale(user?.locale) ?? ('en' satisfies Locale),
    currency: chosen,
    /** Prices are in dollars for now, because the chosen currency's exchange rate isn't known. */
    rateMissing: currency !== chosen,
    saving,
    notice,
    setLocale,
    setCurrency,
  };
}
