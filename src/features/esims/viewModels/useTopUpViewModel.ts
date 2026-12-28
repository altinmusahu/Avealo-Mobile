import { useEffect, useState } from 'react';
import { getMessages, useI18n } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import type { EsimDetail } from '@/services/account/accountTypes';
import { ApiError } from '@/services/api/apiClient';
import { checkoutService } from '@/services/checkout/checkoutService';
import { useCurrency } from '@/state/currency';
import { useOrderAccess } from '../../account/lib/orderAccess';
import { MAX_WAIT_MS, POLL_MS } from '../../checkout/lib/paymentPolling';
import { usePayment, type PaidOrder } from '../../checkout/viewModels/usePayment';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';

/** Where a paid top-up stands; the texts are in `t.esim.topUp.phases`. */
export type TopUpPhase =
  /** The eSIM's history doesn't list the top-up: the payment isn't confirmed yet. */
  | 'confirming'
  /** Paid; the data is being added. */
  | 'adding'
  | 'added'
  | 'failed'
  | 'refunded'
  /** Still no confirmed payment after 10 minutes. It can still arrive. */
  | 'unconfirmed'
  /** Paid, still not added after 10 minutes. */
  | 'slow';

const IN_PROGRESS: (TopUpPhase | null)[] = ['confirming', 'adding'];
/** Don't offer another payment while the last one is open. */
const CAN_PAY: (TopUpPhase | null)[] = [null, 'added', 'refunded'];

async function phaseOf(esim: EsimDetail, order: PaidOrder): Promise<TopUpPhase> {
  const entry = esim.history.find((item) => item.kind === 'TOP_UP' && item.orderNumber === order.orderNumber);
  if (!entry) return 'confirming';
  if (entry.pending) return 'adding';
  // A failed or refunded top-up isn't pending either, so ask the order before saying the data was added.
  const paid = await accountService.findPaidOrder(order);
  if (!paid) return 'adding';
  if (paid.status === 'REFUNDED') return 'refunded';
  if (paid.status === 'FAILED' || paid.items.some((item) => item.status === 'FAILED')) return 'failed';
  return 'added';
}

/**
 * Buying more data for an eSIM the customer has. It never creates a new eSIM,
 * so progress is read from that eSIM's history, not from the order's eSIM.
 * `onEsim` receives every fresh copy of the eSIM.
 */
export function useTopUpViewModel(id: string, esim: EsimDetail | null, onEsim: (esim: EsimDetail) => void) {
  const { t } = useI18n();
  const { usdPrice } = useCurrency();
  const access = useOrderAccess({ pathname: '/esim/[id]', params: { id } });
  const [selectedId, setSelectedId] = useState<string>();
  const [error, setError] = useState<string>();
  /** The new price in US cents, after the server refused the one shown. */
  const [changedPrice, setChangedPrice] = useState<number | null>(null);
  const [phase, setPhase] = useState<TopUpPhase | null>(null);
  /** The top-up just paid for. A new object starts checking (again). */
  const [watched, setWatched] = useState<PaidOrder | null>(null);

  const options = esim?.topUpOptions ?? [];
  // The middle option is the usual pick, so it starts selected.
  const selected = options.find((option) => option.id === selectedId) ?? options[Math.floor(options.length / 2)];

  const payment = usePayment({
    onPaid: (order) => {
      setPhase('confirming');
      setWatched({ ...order });
    },
    onError: handleError,
  });

  // After payment: read the eSIM every 4 s, for up to 10 minutes, until the top-up is settled.
  useEffect(() => {
    if (!watched) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();

    async function check(order: PaidOrder, last: 'confirming' | 'adding') {
      let next: TopUpPhase = last;
      try {
        const fresh = await accountService.getEsim(id);
        if (stopped) return;
        onEsim(fresh);
        next = await phaseOf(fresh, order);
      } catch (err) {
        if (stopped) return;
        if (access.handle(err)) {
          setPhase(null);
          return;
        }
        // Offline for a moment: keep what we know and ask again.
      }
      if (stopped) return;
      if (next !== 'confirming' && next !== 'adding') {
        setPhase(next);
      } else if (Date.now() - startedAt >= MAX_WAIT_MS) {
        setPhase(next === 'adding' ? 'slow' : 'unconfirmed');
      } else {
        const current = next;
        setPhase(current);
        timer = setTimeout(() => check(order, current), POLL_MS);
      }
    }

    check(watched, 'confirming');
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watched, id]);

  function pay() {
    if (!selected || !CAN_PAY.includes(phase)) return;
    setError(undefined);
    setChangedPrice(null);
    setPhase(null);
    setWatched(null);
    payment.pay(selected, () =>
      checkoutService.startTopUp(id, { optionId: selected.id, priceMinor: selected.priceMinor, method: 'other' }),
    );
  }

  async function handleError(err: unknown) {
    const messages = getMessages();
    const problem = access.handle(err);
    if (problem === 'signedOut') return;
    if (problem === 'unverified') {
      access.verifyEmail();
      return;
    }
    if (!(err instanceof ApiError)) {
      setError(errorMessage(err));
    } else if (err.code === 'CONFLICT' || err.code === 'NOT_FOUND') {
      // The price changed or the option is gone. Show what's on sale now; only the customer can confirm it.
      try {
        const fresh = await accountService.getEsim(id);
        onEsim(fresh);
        const current = fresh.topUpOptions.find((option) => option.id === selected?.id);
        if (!current) setError(messages.esim.topUp.gone);
        else if (current.priceMinor === selected?.priceMinor) setError(messages.esim.topUp.unavailable);
        else {
          setSelectedId(current.id);
          setChangedPrice(current.priceMinor);
        }
      } catch (reloadError) {
        setError(errorMessage(reloadError));
      }
    } else {
      setError(err.status >= 500 ? messages.esim.topUp.unavailable : errorMessage(err));
    }
  }

  const info =
    changedPrice !== null
      ? t.esim.topUp.priceChanged(usdPrice(changedPrice))
      : payment.ended === 'cancelled'
        ? t.checkout.payment.cancelled
        : payment.ended === 'dismissed'
          ? t.esim.topUp.notCompleted
          : null;

  return {
    /** Empty hides the section: this eSIM can't be topped up, or a payment is still open. */
    options: CAN_PAY.includes(phase) ? options : [],
    selected,
    select: (optionId: string) => {
      setSelectedId(optionId);
      setChangedPrice(null);
    },
    pay,
    submitting: payment.submitting,
    paymentSheet: payment.sheet,
    error,
    info,
    phase,
    inProgress: IN_PROGRESS.includes(phase),
    checkAgain:
      watched && (phase === 'unconfirmed' || phase === 'slow')
        ? () => {
            setPhase('confirming');
            setWatched({ ...watched });
          }
        : null,
  };
}
