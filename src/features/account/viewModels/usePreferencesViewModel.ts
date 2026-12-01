import { useState } from 'react';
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

  async function update(field: Field, value: string, label: string) {
    if (!user || pending[field] !== undefined || user[field] === value) return;
    setPending((prev) => ({ ...prev, [field]: value }));
    try {
      const next = await accountService.updateProfile(
        field === 'locale' ? { locale: value } : { preferredCurrency: value as Currency },
      );
      updateUser(next);
      show(`${label} saved`);
    } catch (err) {
      // Rollback: dropping the pending value shows the saved one again.
      show(errorMessage(err), 'error');
    } finally {
      setPending((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  return {
    locale: pending.locale ?? user?.locale ?? 'en',
    currency: pending.preferredCurrency ?? user?.preferredCurrency ?? 'EUR',
    saving: pending.locale !== undefined || pending.preferredCurrency !== undefined,
    notice,
    setLocale: (value: string) => update('locale', value, 'Language'),
    setCurrency: (value: Currency) => update('preferredCurrency', value, 'Currency'),
  };
}
