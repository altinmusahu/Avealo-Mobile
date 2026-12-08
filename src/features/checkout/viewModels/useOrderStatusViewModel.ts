import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { getMessages } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import { checkoutService } from '@/services/checkout/checkoutService';
import type { CheckoutOrder } from '@/services/checkout/checkoutTypes';
import type { OrderStatusParams } from './useCheckoutViewModel';

/** As on the web success page. */
const POLL_MS = 4000;
const MAX_WAIT_MS = 10 * 60 * 1000;
/** A just-paid order can still read PENDING until Stripe confirms; check a few times before saying "not paid". */
const UNPAID_GRACE_CHECKS = 3;
const MAX_FAILED_CHECKS = 3;

export type OrderPhase =
  /** First check, or still confirming a PENDING order. */
  | 'checking'
  /** The confirm endpoint isn't on the backend yet. */
  | 'unconfirmable'
  /** Not paid (or cancelled): the customer wasn't charged. */
  | 'unpaid'
  /** Paid; the provider is still allocating the eSIM. */
  | 'preparing'
  /** Paid, still no eSIM after 10 minutes. */
  | 'slow'
  | 'ready'
  /** Paid, but the eSIM couldn't be issued. */
  | 'failed'
  | 'refunded'
  /** The backend couldn't be reached several times in a row, or the order doesn't exist. */
  | 'error';

function phaseFor(order: CheckoutOrder, unpaidChecks: number): OrderPhase {
  const item = order.items[0];
  switch (order.status) {
    case 'PENDING':
      return unpaidChecks < UNPAID_GRACE_CHECKS ? 'checking' : 'unpaid';
    case 'CANCELLED':
      return 'unpaid';
    case 'REFUNDED':
    case 'PARTIALLY_REFUNDED':
      return 'refunded';
    case 'FAILED':
      return 'failed';
    default:
      if (item?.esim) return 'ready';
      if (item?.status === 'FAILED') return 'failed';
      return Date.now() - Date.parse(order.createdAt) > MAX_WAIT_MS ? 'slow' : 'preparing';
  }
}

const KEEP_POLLING: OrderPhase[] = ['checking', 'preparing'];

/** Phases where the order was paid, so it's in the customer's order list. */
const PAID_PHASES: OrderPhase[] = ['preparing', 'slow', 'ready', 'failed', 'refunded'];

/**
 * Asks the backend (never the redirect) what happened to the order, and keeps
 * asking every 4 s while payment is being confirmed or the eSIM allocated.
 */
export function useOrderStatusViewModel(params: OrderStatusParams) {
  const router = useRouter();
  const { orderId, orderNumber, sessionId, slug, planId } = params;
  const hasReference = Boolean(orderId || orderNumber || sessionId);
  const initialPhase: OrderPhase = hasReference ? 'checking' : 'error';
  const [order, setOrder] = useState<CheckoutOrder | null>(null);
  const [phase, setPhase] = useState<OrderPhase>(initialPhase);
  const [error, setError] = useState<string | undefined>(
    hasReference ? undefined : getMessages().order.incompleteLink,
  );
  const state = useRef<{ phase: OrderPhase; unpaid: number; failed: number; inFlight: boolean; mounted: boolean }>({
    phase: initialPhase,
    unpaid: 0,
    failed: 0,
    inFlight: false,
    mounted: false,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function update(next: OrderPhase) {
    state.current.phase = next;
    setPhase(next);
  }

  async function check() {
    const s = state.current;
    if (s.inFlight || !s.mounted) return;
    s.inFlight = true;
    if (timer.current) clearTimeout(timer.current);

    try {
      const next = await checkoutService.confirmOrder({ orderId, orderNumber, sessionId });
      s.failed = 0;
      if (next.status === 'PENDING') s.unpaid += 1;
      setOrder(next);
      setError(undefined);
      update(phaseFor(next, s.unpaid));
    } catch (err) {
      if (err instanceof ApiError && err.isMissingEndpoint) {
        update('unconfirmable');
      } else if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        setError(getMessages().order.notFound);
        update('error');
      } else {
        s.failed += 1;
        setError(err instanceof ApiError ? err.message : undefined);
        if (s.failed >= MAX_FAILED_CHECKS) update('error');
      }
    } finally {
      s.inFlight = false;
      if (s.mounted && KEEP_POLLING.includes(s.phase)) {
        timer.current = setTimeout(check, POLL_MS);
      }
    }
  }

  useEffect(() => {
    const s = state.current;
    s.mounted = true;
    if (hasReference) check();
    return () => {
      s.mounted = false;
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const item = order?.items[0] ?? null;
  const [openingOrder, setOpeningOrder] = useState(false);

  /** Order detail: this order when its id is known, else the newest order (the one just placed). */
  async function viewOrder() {
    const known = order?.id ?? orderId;
    if (known) {
      router.push({ pathname: '/order/[id]', params: { id: known } });
      return;
    }
    if (openingOrder) return;
    setOpeningOrder(true);
    try {
      const [newest] = await accountService.getRecentOrders(1);
      if (newest) router.push({ pathname: '/order/[id]', params: { id: newest.id } });
      else router.push('/account/orders');
    } catch {
      router.push('/account/orders');
    } finally {
      setOpeningOrder(false);
    }
  }

  return {
    phase,
    order,
    item,
    esim: item?.esim ?? null,
    orderNumber: order?.orderNumber ?? orderNumber ?? null,
    error,
    checkAgain: () => {
      Object.assign(state.current, { unpaid: 0, failed: 0 });
      update('checking');
      check();
    },
    tryAgain: () =>
      slug && planId
        ? router.replace({ pathname: '/checkout/confirm', params: { slug, planId } })
        : router.replace('/destinations'),
    canViewOrder: PAID_PHASES.includes(phase),
    viewOrder,
    openMyEsims: () => router.replace('/myesims'),
    done: () => router.replace('/home'),
  };
}
