import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { getMessages } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import type { OrderDetail } from '@/services/account/accountTypes';
import { useOrderAccess } from '../../account/lib/orderAccess';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { MAX_WAIT_MS, POLL_MS } from '../lib/paymentPolling';
import type { PaidOrder } from './usePayment';

const MAX_FAILED_CHECKS = 3;

export type OrderPhase =
  /** The server doesn't know of a payment yet: orders only exist for customers once paid. */
  | 'checking'
  /** Still no confirmed payment after 10 minutes. It can still arrive. */
  | 'unconfirmed'
  /** Paid; the eSIM is being prepared. */
  | 'preparing'
  /** Paid, still no eSIM after 10 minutes. */
  | 'slow'
  | 'ready'
  /** Paid, but the eSIM couldn't be issued. */
  | 'failed'
  | 'refunded'
  /** The backend couldn't be reached several times in a row. */
  | 'error';

/** `order` is null while the payment isn't confirmed. */
function phaseFor(order: OrderDetail | null, timedOut: boolean): OrderPhase {
  if (!order) return timedOut ? 'unconfirmed' : 'checking';
  const item = order.items[0];
  if (order.status === 'REFUNDED') return 'refunded';
  if (item?.esim) return 'ready';
  if (order.status === 'FAILED' || item?.status === 'FAILED') return 'failed';
  return timedOut ? 'slow' : 'preparing';
}

const KEEP_POLLING: OrderPhase[] = ['checking', 'preparing'];

/**
 * Asks the backend (never the payment page's redirect) what happened to a new
 * eSIM's order, every 4 s for up to 10 minutes. Top-ups have their own check,
 * on the eSIM they belong to (useTopUpViewModel).
 */
export function useOrderStatusViewModel({ orderId, orderNumber }: PaidOrder) {
  const router = useRouter();
  const access = useOrderAccess({ pathname: '/checkout/return', params: { orderId, orderNumber } });
  const hasReference = Boolean(orderId || orderNumber);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [phase, setPhase] = useState<OrderPhase>(hasReference ? 'checking' : 'error');
  const [error, setError] = useState<string | undefined>(
    hasReference ? undefined : getMessages().order.incompleteLink,
  );
  const state = useRef({ startedAt: 0, failed: 0, inFlight: false, mounted: false });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function check() {
    const s = state.current;
    if (s.inFlight || !s.mounted) return;
    s.inFlight = true;
    if (timer.current) clearTimeout(timer.current);

    let next: OrderPhase | null = null;
    try {
      const found = await accountService.findPaidOrder({ orderId, orderNumber });
      if (!s.mounted) return;
      s.failed = 0;
      setOrder(found);
      setError(undefined);
      next = phaseFor(found, Date.now() - s.startedAt >= MAX_WAIT_MS);
    } catch (err) {
      if (!s.mounted) return;
      const problem = access.handle(err);
      s.failed += 1;
      if (problem === 'unverified') setError(getMessages().orders.verifyTitle);
      else setError(err instanceof ApiError ? errorMessage(err) : undefined);
      if (problem || s.failed >= MAX_FAILED_CHECKS) next = 'error';
    } finally {
      s.inFlight = false;
    }
    if (next) setPhase(next);
    if (next === null || KEEP_POLLING.includes(next)) timer.current = setTimeout(check, POLL_MS);
  }

  function start() {
    Object.assign(state.current, { startedAt: Date.now(), failed: 0 });
    check();
  }

  useEffect(() => {
    const s = state.current;
    s.mounted = true;
    if (hasReference) start();
    return () => {
      s.mounted = false;
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const item = order?.items[0] ?? null;

  return {
    phase,
    order,
    item,
    esim: item?.esim ?? null,
    orderNumber: order?.orderNumber ?? orderNumber ?? null,
    error,
    canCheckAgain: hasReference,
    checkAgain: () => {
      setPhase('checking');
      start();
    },
    viewOrder: order
      ? () => router.push({ pathname: '/order/[id]', params: { id: order.id } })
      : null,
    openMyEsims: () => router.replace('/myesims'),
    done: () => router.replace('/home'),
  };
}
