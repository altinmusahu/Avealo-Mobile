import Constants from 'expo-constants';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { getMessages, useI18n } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import { useCurrency } from '@/state/currency';
import { useSession } from '@/state/session';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { isCurrent } from '../../esims/lib/esimFormat';
import { confirmAction, languageLabel, memberSince, openSite, SITE_LINKS } from '../lib/accountLogic';

/** The Account tab: profile header, eSIM summary and the settings menu. */
export function useAccountViewModel() {
  const router = useRouter();
  const { user, updateUser, signOut } = useSession();
  // Re-render in a new language (member-since date, version line).
  const { t } = useI18n();
  const { chosen: currency } = useCurrency();
  /** null = unknown (not loaded yet, or it failed). */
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

  return {
    user,
    error,
    refreshing,
    signingOut,
    activeEsims,
    memberSince: user ? memberSince(user.createdAt) : '',
    preferencesSummary: user ? `${languageLabel(user.locale)} · ${currency}` : '',
    version: t.account.version(
      Constants.expoConfig?.version ?? '—',
      Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : 'Web',
    ),
    refresh: () => {
      setRefreshing(true);
      load();
    },
    open: (path: '/account/profile' | '/account/preferences' | '/account/security' | '/account/orders' | '/account/notifications') =>
      router.push(path),
    openEsims: () => router.replace('/myesims'),
    verifyEmail: () => router.push('/verify-email'),
    openSite: (key: keyof typeof SITE_LINKS) => openSite(SITE_LINKS[key]),
    signOut: async () => {
      const m = getMessages();
      const ok = await confirmAction({
        title: m.account.signOutTitle,
        message: m.account.signOutMessage,
        confirmLabel: m.common.signOut,
        destructive: true,
      });
      if (!ok) return;
      setSigningOut(true);
      // The root layout sends signed-out users to the welcome screen.
      await signOut();
    },
  };
}
