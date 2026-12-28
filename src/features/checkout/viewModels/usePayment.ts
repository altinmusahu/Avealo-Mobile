import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { getMessages } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { checkoutService } from '@/services/checkout/checkoutService';
import type { StartPaymentResponse } from '@/services/checkout/checkoutTypes';

/**
 * A payment page closed before paying is reused when Pay is tapped again, rather
 * than creating another order. Paysera's links live 30 minutes; keep a margin.
 */
const REUSE_MS = 25 * 60 * 1000;

/** What is being paid for: a plan or a top-up option, at the price shown in US cents. */
type Product = { id: string; priceMinor: number };
type PendingPayment = Product & { url: string; orderNumber: string; createdAt: number };

/** `orderId` is only known once Paysera sent the customer back (not on the web). */
export type PaidOrder = { orderId?: string; orderNumber?: string };

type Options = {
  /** The customer finished on the payment page. That proves nothing yet: ask the backend. */
  onPaid: (order: PaidOrder) => void;
  onError: (error: unknown) => void | Promise<void>;
};

const isReusable = (payment: PendingPayment | null, product: Product): payment is PendingPayment =>
  payment !== null &&
  payment.id === product.id &&
  payment.priceMinor === product.priceMinor &&
  Date.now() - payment.createdAt < REUSE_MS;

/** Paying on Paysera's page, shared by checkout and top-ups. Spread `sheet` on a <PaymentSheet>. */
export function usePayment({ onPaid, onError }: Options) {
  const [submitting, setSubmitting] = useState(false);
  /** Paysera's page, while the payment sheet is open. */
  const [url, setUrl] = useState<string | null>(null);
  /** How the last attempt ended without a payment. */
  const [ended, setEnded] = useState<'cancelled' | 'dismissed' | null>(null);
  const pending = useRef<PendingPayment | null>(null);

  function close() {
    setUrl(null);
    setSubmitting(false);
  }

  async function pay(product: Product, start: () => Promise<StartPaymentResponse>) {
    if (submitting) return;
    setSubmitting(true);
    setEnded(null);

    // Closed the sheet a moment ago: open the same payment page again.
    if (isReusable(pending.current, product)) {
      setUrl(pending.current.url);
      return;
    }
    pending.current = null;

    // On the web, open the tab during the tap so pop-up blockers allow it; it's pointed at the payment page below.
    const webTab = Platform.OS === 'web' ? window.open('', '_blank') : null;
    try {
      const payment = await start();
      const page = 'url' in payment ? payment.url : null;
      if (!page) throw new ApiError(503, 'CHECKOUT_UNAVAILABLE', getMessages().checkout.unavailable);

      if (Platform.OS === 'web') {
        if (webTab) webTab.location.href = page;
        else window.open(page, '_blank');
        close();
        onPaid({ orderNumber: payment.orderNumber });
        return;
      }
      // Phones: Paysera's page in a sheet over this screen (see PaymentSheet).
      pending.current = { ...product, url: page, orderNumber: payment.orderNumber, createdAt: Date.now() };
      setUrl(page);
    } catch (error) {
      webTab?.close();
      await onError(error);
      setSubmitting(false);
    }
  }

  return {
    submitting,
    ended,
    pay,
    sheet: {
      url,
      onPaid: (orderId: string, returnUrl: string) => {
        const orderNumber = pending.current?.orderNumber;
        pending.current = null;
        close();
        checkoutService.confirmPayment(returnUrl);
        onPaid({ orderId, orderNumber });
      },
      /** Paysera sent the customer back without payment; that payment link is spent. */
      onCancelled: () => {
        pending.current = null;
        close();
        setEnded('cancelled');
      },
      /** The customer closed the sheet. The link stays usable for the next tap on Pay. */
      onDismiss: () => {
        close();
        setEnded('dismissed');
      },
    },
  };
}
