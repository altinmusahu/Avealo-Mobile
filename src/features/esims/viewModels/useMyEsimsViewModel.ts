import { useFocusEffect, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { SITE_URL } from '@/config/env';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import type { EsimSummary, OrderSummary } from '@/services/account/accountTypes';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { isCurrent } from '../lib/esimFormat';

/** While an eSIM is still being prepared, check back this often. */
const PROVISIONING_POLL_MS = 15_000;

const missing = (error: unknown) => error instanceof ApiError && error.isMissingEndpoint;

export function useMyEsimsViewModel() {
  const router = useRouter();
  const [esims, setEsims] = useState<EsimSummary[] | null>(null);
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  /** The account endpoints aren't on the backend yet. */
  const [unavailable, setUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load(pull = false) {
    if (pull) setRefreshing(true);
    const [esimResult, orderResult] = await Promise.allSettled([
      accountService.getEsims(),
      accountService.getOrders(5),
    ]);

    if (esimResult.status === 'fulfilled') {
      setEsims(esimResult.value);
      setUnavailable(false);
      setError(null);
    } else if (missing(esimResult.reason)) {
      setUnavailable(true);
    } else {
      setError(errorMessage(esimResult.reason));
    }
    // Orders are optional: the section just hides when they can't load.
    setOrders(orderResult.status === 'fulfilled' ? orderResult.value : null);
    setLoading(false);
    setRefreshing(false);
  }

  // Reload whenever the tab comes back into view (e.g. after a purchase).
  useFocusEffect(
    useCallback(() => {
      load();
    }, []),
  );

  const preparing = esims?.some((esim) => esim.status === 'PROVISIONING') ?? false;
  useEffect(() => {
    if (!preparing) return;
    const timer = setInterval(() => load(), PROVISIONING_POLL_MS);
    return () => clearInterval(timer);
  }, [preparing]);

  const current = esims?.filter((esim) => isCurrent(esim.status)) ?? [];
  const past = esims?.filter((esim) => !isCurrent(esim.status)) ?? [];

  return {
    loading: loading && esims === null && !unavailable,
    error: esims === null ? error : null,
    unavailable,
    refreshing,
    featured: current[0] ?? null,
    current: current.slice(1),
    past,
    orders,
    isEmpty: esims !== null && esims.length === 0,
    refresh: () => load(true),
    retry: () => {
      setLoading(true);
      load();
    },
    openEsim: (esim: EsimSummary) => router.push({ pathname: '/esim/[id]', params: { id: esim.id } }),
    browse: () => router.replace('/destinations'),
    openOnWeb: () => WebBrowser.openBrowserAsync(`${SITE_URL}/account/esims/`),
    openGuide: () => WebBrowser.openBrowserAsync(`${SITE_URL}/guide/`),
  };
}
