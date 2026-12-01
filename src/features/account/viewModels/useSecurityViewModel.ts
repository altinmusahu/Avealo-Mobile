import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ApiError } from '@/services/api/apiClient';
import { authService } from '@/services/auth/authService';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useNotice } from '../components/Notice';
import { confirmAction } from '../lib/accountLogic';

function retryText(seconds?: number) {
  if (!seconds) return 'Please wait a moment and try again.';
  return seconds < 90 ? `Try again in ${seconds} seconds.` : `Try again in ${Math.ceil(seconds / 60)} minutes.`;
}

export function useSecurityViewModel() {
  const router = useRouter();
  const { user, signOut } = useSession();
  const [sendingReset, setSendingReset] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { notice, show } = useNotice(4000);

  return {
    email: user?.email ?? '',
    sendingReset,
    signingOut,
    notice,
    /** No in-app password change exists yet: email a reset link instead. */
    changePassword: async () => {
      if (!user || sendingReset) return;
      const ok = await confirmAction({
        title: 'Change password',
        message: `We’ll email a link to ${user.email} to set a new password. The link works for 30 minutes.`,
        confirmLabel: 'Send link',
      });
      if (!ok) return;
      setSendingReset(true);
      try {
        await authService.requestPasswordReset(user.email);
        show(`Check ${user.email} for a link to set a new password.`);
      } catch (err) {
        show(
          err instanceof ApiError && err.status === 429
            ? `Too many requests. ${retryText(err.retryAfterSeconds)}`
            : errorMessage(err),
          'error',
        );
      } finally {
        setSendingReset(false);
      }
    },
    signOut: async () => {
      const ok = await confirmAction({
        title: 'Sign out?',
        message: 'You can sign back in any time with your email and password.',
        confirmLabel: 'Sign out',
        destructive: true,
      });
      if (!ok) return;
      setSigningOut(true);
      await signOut();
    },
    deleteAccount: () => router.push('/account/delete'),
  };
}
