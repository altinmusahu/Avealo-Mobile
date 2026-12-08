import { useState } from 'react';
import { getMessages, setAppLocale, toLocale, type Locale } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import type { Currency } from '@/services/auth/authTypes';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useNotice } from '../components/Notice';

type Field = 'locale' | 'preferredCurrency';

/** Language and currency: each saves as soon as it's picked, and rolls back if the save fails. */
export function usePreferencesViewModel() {
  const { user, updateUser } = useSession();
  /** Picked but not yet confirmed by the server. */
  const [pending, setPending] = useState<Partial<Record<Field, string>>>({});
  const { notice, show } = useNotice();

  async function update(field: Field, value: string) {
    if (!user || pending[field] !== undefined || user[field] === value) return;
    setPending((prev) => ({ ...prev, [field]: value }));
    // The app switches language at once; the account follows.
    if (field === 'locale') setAppLocale(value);
    try {
      const next = await accountService.updateProfile(
        field === 'locale' ? { locale: value } : { preferredCurrency: value as Currency },
      );
      updateUser(next);
      // Read at call time, so the message is in the language just picked.
      const t = getMessages().preferences;
      show(field === 'locale' ? t.languageSaved : t.currencySaved);
    } catch (err) {
      // Rollback: dropping the pending value shows the saved one again.
      if (field === 'locale') setAppLocale(user.locale);
      show(errorMessage(err), 'error');
    } finally {
      setPending((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  return {
    /** Unknown or old values ("sq") show as English, like the server's default. */
    locale: toLocale(pending.locale ?? user?.locale) ?? ('en' satisfies Locale),
    currency: (pending.preferredCurrency ?? user?.preferredCurrency ?? 'EUR') as Currency,
    saving: pending.locale !== undefined || pending.preferredCurrency !== undefined,
    notice,
    setLocale: (value: Locale) => update('locale', value),
    setCurrency: (value: Currency) => update('preferredCurrency', value),
  };
}
