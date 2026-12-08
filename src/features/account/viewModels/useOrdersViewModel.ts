import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { accountService } from '@/services/account/accountService';
import type { OrderSummary } from '@/services/account/accountTypes';
import type { PageMeta } from '@/services/api/apiClient';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useOrderAccess } from '../lib/orderAccess';

/** Appends a page, skipping orders already shown (pages shift when a new order arrives). */
function append(current: OrderSummary[], next: OrderSummary[]) {
  const seen = new Set(current.map((order) => order.id));
  return [...current, ...next.filter((order) => !seen.has(order.id))];
}

/** Account → Orders: the customer's orders, newest first, a page at a time. */
export function useOrdersViewModel() {
  const router = useRouter();
  const access = useOrderAccess('/account/orders');
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** 403: the server wants a verified email first. */
  const [unverified, setUnverified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  /** Bumped by every first-page load, so a slower older response can't overwrite a newer one. */
  const generation = useRef(0);
  const moreInFlight = useRef(false);

  function loadFirstPage() {
    const current = ++generation.current;
    const stale = () => current !== generation.current;
    return accountService
      .listOrders(1)
      .then(
        (page) => {
          if (stale()) return;
          setOrders(page.items);
          setMeta(page);
          setError(null);
          setUnverified(false);
          setMoreFailed(false);
        },
        (err) => {
          if (stale()) return;
          const problem = access.handle(err);
          if (problem === 'unverified') setUnverified(true);
          else if (problem === null) setError(errorMessage(err));
        },
      )
      .finally(() => {
        if (stale()) return;
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    loadFirstPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasMore = meta !== null && meta.page * meta.pageSize < meta.total;

  /** Next page. After a failure only an explicit retry tries again, not every scroll. */
  async function loadMore(retrying = false) {
    if (!meta || !hasMore || moreInFlight.current || (moreFailed && !retrying)) return;
    moreInFlight.current = true;
    setLoadingMore(true);
    setMoreFailed(false);
    const current = generation.current;
    try {
      const page = await accountService.listOrders(meta.page + 1, meta.pageSize);
      if (current !== generation.current) return;
      setOrders((shown) => append(shown ?? [], page.items));
      setMeta(page);
    } catch (err) {
      if (current !== generation.current) return;
      const problem = access.handle(err);
      if (problem === 'unverified') setUnverified(true);
      else if (problem === null) setMoreFailed(true);
    } finally {
      moreInFlight.current = false;
      setLoadingMore(false);
    }
  }

  return {
    orders,
    loading: loading && orders === null,
    error: orders ? null : error,
    unverified,
    refreshing,
    hasMore,
    loadingMore,
    moreFailed,
    refresh: () => {
      setRefreshing(true);
      loadFirstPage();
    },
    retry: () => {
      setLoading(true);
      setError(null);
      loadFirstPage();
    },
    loadMore: () => loadMore(),
    retryMore: () => loadMore(true),
    openOrder: (order: OrderSummary) => router.push({ pathname: '/order/[id]', params: { id: order.id } }),
    browse: () => router.replace('/destinations'),
    verifyEmail: access.verifyEmail,
  };
}
