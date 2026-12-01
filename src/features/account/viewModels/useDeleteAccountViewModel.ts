import { useState } from 'react';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { confirmAction, openSite, SITE_LINKS } from '../lib/accountLogic';

export const DELETE_CONFIRMATION = 'DELETE';

export function useDeleteAccountViewModel() {
  const { user, signOut } = useSession();
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string>();
  /** The delete endpoint isn't on the backend yet. */
  const [unavailable, setUnavailable] = useState(false);

  const confirmed = typed.trim().toUpperCase() === DELETE_CONFIRMATION;

  async function remove() {
    if (!confirmed || deleting) return;
    const ok = await confirmAction({
      title: 'Delete your account?',
      message: 'This can’t be undone. Installed eSIMs keep working until they expire.',
      confirmLabel: 'Delete account',
      destructive: true,
    });
    if (!ok) return;

    setDeleting(true);
    setError(undefined);
    try {
      await accountService.deleteAccount();
      // The server ended the session; clear it here too. The root layout then shows the welcome screen.
      await signOut();
    } catch (err) {
      if (err instanceof ApiError && err.isMissingEndpoint) setUnavailable(true);
      else setError(errorMessage(err));
      setDeleting(false);
    }
  }

  return {
    email: user?.email ?? '',
    typed,
    confirmed,
    deleting,
    error,
    unavailable,
    setTyped: (value: string) => {
      setTyped(value);
      setError(undefined);
    },
    remove,
    contactSupport: () => openSite(`${SITE_LINKS.contact}?topic=account`),
  };
}
