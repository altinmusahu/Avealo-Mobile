import Constants from 'expo-constants';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { isCurrent } from '../../esims/lib/esimFormat';
import { CURRENCIES, confirmAction, languageLabel, memberSince, openSite, SITE_LINKS } from '../lib/accountLogic';

/** The Account tab: profile header, eSIM summary and the settings menu. */
export function useAccountViewModel() {
  const router = useRouter();
  const { user, updateUser, signOut } = useSession();
  /** null = unknown (the eSIM endpoint isn't on the backend yet, or it failed). */
  const [activeEsims, setActiveEsims] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  /** Reloads the profile without ever signing out on a network error (a 401 still does, via the API client). */
  function load() {
    const profile = accountService.getProfile().then(
      (next) => {
        updateUser(next);
        setError(null);
      },
      (err) => setError(err instanceof ApiError && err.status === 401 ? null : errorMessage(err)),
    );
    const esims = accountService.getEsims().then(
      (list) => setActiveEsims(list.filter((esim) => isCurrent(esim.status)).length),
      () => setActiveEsims(null),
    );
    return Promise.all([profile, esims]).finally(() => setRefreshing(false));
  }

  useFocusEffect(
    useCallback(() => {
      load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const currency = CURRENCIES.find((item) => item.value === user?.preferredCurrency)?.value ?? user?.preferredCurrency;

  return {
    user,
    error,
    refreshing,
    signingOut,
    activeEsims,
    memberSince: user ? memberSince(user.createdAt) : '',
    preferencesSummary: user ? `${languageLabel(user.locale)} · ${currency}` : '',
    version: `Version ${Constants.expoConfig?.version ?? '—'} · ${Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : 'Web'}`,
    refresh: () => {
      setRefreshing(true);
      load();
    },
    open: (path: '/account/profile' | '/account/preferences' | '/account/security' | '/account/orders' | '/account/payments' | '/account/notifications') =>
      router.push(path),
    openEsims: () => router.replace('/myesims'),
    verifyEmail: () => router.push('/verify-email'),
    openSite: (key: keyof typeof SITE_LINKS) => openSite(SITE_LINKS[key]),
    signOut: async () => {
      const ok = await confirmAction({
        title: 'Sign out?',
        message: 'You can sign back in any time with your email and password.',
        confirmLabel: 'Sign out',
        destructive: true,
      });
      if (!ok) return;
      setSigningOut(true);
      // The root layout sends signed-out users to the welcome screen.
      await signOut();
    },
  };
}
