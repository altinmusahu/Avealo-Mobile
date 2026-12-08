import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { getMessages } from '@/i18n';
import { ApiError, sessionHeaders } from '@/services/api/apiClient';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { CatalogueEntry, PlanOption } from '@/services/catalogue/catalogueTypes';
import { checkoutService, testModeOrderId } from '@/services/checkout/checkoutService';
import { useSession } from '@/state/session';
import { isPurchasablePlanId } from '../../destinations/lib/catalogueLogic';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';

/** Where the payment page should send the customer back to (avealo://checkout/return, exp://…/--/checkout/return in Expo Go). */
const returnUrl = () => Linking.createURL('checkout/return');

/**
 * A payment page closed before paying is reused when Pay is tapped again, rather
 * than creating another order. Paysera's links live 30 minutes; keep a margin.
 */
const REUSE_PAYMENT_MS = 25 * 60 * 1000;

type PendingPayment = { url: string; orderNumber: string; planId: string; createdAt: number };

/** Still open-able: same plan, and the link hasn't expired yet. */
const isReusable = (payment: PendingPayment | null, planId: string): payment is PendingPayment =>
  payment !== null && payment.planId === planId && Date.now() - payment.createdAt < REUSE_PAYMENT_MS;

const pendingPayment = (url: string, orderNumber: string, planId: string): PendingPayment => ({
  url,
  orderNumber,
  planId,
  createdAt: Date.now(),
});

/** The order-status screen's query params. */
export type OrderStatusParams = {
  orderId?: string;
  orderNumber?: string;
  sessionId?: string;
  slug?: string;
  planId?: string;
};

export function useCheckoutViewModel(slug: string, planId: string) {
  const router = useRouter();
  const { setReturnTo } = useSession();
  const [entry, setEntry] = useState<CatalogueEntry | null>(null);
  const [plan, setPlan] = useState<PlanOption | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** The plan isn't sold any more (or never was). */
  const [planGone, setPlanGone] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [termsError, setTermsError] = useState<string>();
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  /** Paysera's page, while the payment sheet is open. */
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  /** Neutral note after the sheet closes without paying. */
  const [info, setInfo] = useState<string>();
  const pending = useRef<PendingPayment | null>(null);

  /** State only changes in the promise callbacks, so it can run from an effect. */
  function load() {
    return catalogueService
      .getPlans(slug)
      .then(
        (data) => {
          const match = data.plans?.find((option) => option.id === planId) ?? null;
          setEntry(data.entry);
          setPlan(match);
          setPlanGone(!match || !isPurchasablePlanId(planId));
          setLoadError(null);
        },
        (err) => {
          if (err instanceof ApiError && err.code === 'NOT_FOUND') setPlanGone(true);
          else setLoadError(errorMessage(err));
        },
      )
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, planId]);

  const needsTerms = plan?.details?.kind === 'number';

  function showStatus(params: OrderStatusParams) {
    router.replace({ pathname: '/checkout/return', params: { ...params, slug, planId } });
  }

  async function pay() {
    if (submitting || !plan) return;
    if (needsTerms && !acceptTerms) {
      setTermsError(getMessages().checkout.acceptTermsError);
      return;
    }

    setSubmitting(true);
    setError(undefined);
    setInfo(undefined);
    setTermsError(undefined);

    // Closed the sheet a moment ago: open the same payment page again.
    const previous = pending.current;
    if (Platform.OS !== 'web' && isReusable(previous, plan.id)) {
      setPaymentUrl(previous.url);
      return;
    }
    pending.current = null;

    // On the web, open the tab during the tap so pop-up blockers allow it; it's pointed at the payment page below.
    const webTab = Platform.OS === 'web' ? window.open('', '_blank') : null;

    try {
      const checkout = await checkoutService.startCheckout({
        planId: plan.id,
        destination: slug,
        acceptTerms: needsTerms ? acceptTerms : false,
        client: 'app',
        returnUrl: returnUrl(),
      });
      const order = { orderId: checkout.orderId, orderNumber: checkout.orderNumber };

      // Payment-free test mode: the order already exists and is paid.
      const testOrderId = testModeOrderId(checkout.url);
      if (testOrderId) {
        webTab?.close();
        showStatus({ ...order, orderId: testOrderId });
        return;
      }

      if (Platform.OS === 'web') {
        if (webTab) webTab.location.href = checkout.url;
        else window.open(checkout.url, '_blank');
        showStatus(order);
        return;
      }

      // Phones: Paysera's page in a sheet over this screen (see PaymentSheet).
      pending.current = pendingPayment(checkout.url, checkout.orderNumber, plan.id);
      setPaymentUrl(checkout.url);
    } catch (err) {
      webTab?.close();
      setSubmitting(false);
      handleError(err);
    }
  }

  /**
   * Paysera sent the customer back as paid. The status screen asks the backend
   * whether that's true; the redirect alone proves nothing.
   */
  function paymentPaid(orderId: string, siteReturnUrl: string) {
    const orderNumber = pending.current?.orderNumber;
    pending.current = null;
    setPaymentUrl(null);
    // The site's return page asks Paysera about the order and starts delivering
    // the eSIM straight away, without waiting for Paysera's webhook. Fire and forget.
    fetch(siteReturnUrl, { headers: sessionHeaders(), credentials: 'omit' }).catch(() => undefined);
    showStatus({ orderId, orderNumber });
  }

  /** Paysera sent the customer back without payment; that payment link is spent. */
  function paymentCancelled() {
    pending.current = null;
    setPaymentUrl(null);
    setSubmitting(false);
    setInfo(getMessages().checkout.payment.cancelled);
  }

  /** The customer closed the sheet. The link stays usable for the next Pay tap. */
  function paymentDismissed() {
    setPaymentUrl(null);
    setSubmitting(false);
    setInfo(getMessages().checkout.payment.notCompleted);
  }

  function handleError(err: unknown) {
    const t = getMessages();
    if (!(err instanceof ApiError)) {
      setError(errorMessage(err));
      return;
    }
    switch (err.code) {
      case 'UNAUTHORIZED':
        // The API client has already signed the user out; come back here after logging in.
        setReturnTo({ pathname: '/checkout/confirm', params: { slug, planId } });
        return;
      case 'NOT_FOUND':
        catalogueService.invalidatePlans(slug);
        setPlanGone(true);
        return;
      case 'CHECKOUT_UNAVAILABLE':
        setError(t.checkout.unavailable);
        return;
      case 'TOO_MANY_REQUESTS':
        setError(errorMessage(err));
        return;
      case 'VALIDATION_ERROR':
        if (err.fieldErrors.acceptTerms?.length) {
          setTermsError(t.checkout.acceptTermsError);
          return;
        }
        setError(err.message);
        return;
      default:
        setError(err.message);
    }
  }

  return {
    entry,
    plan,
    loading,
    loadError,
    planGone,
    needsTerms,
    terms: plan?.details?.terms ?? [],
    acceptTerms,
    termsError,
    error,
    info,
    submitting,
    paymentUrl,
    paymentPaid,
    paymentCancelled,
    paymentDismissed,
    toggleAcceptTerms: () => {
      setAcceptTerms((value) => !value);
      setTermsError(undefined);
    },
    pay,
    retry: () => {
      setLoading(true);
      load();
    },
    backToDestination: () =>
      router.replace({ pathname: '/destination/[slug]', params: { slug } }),
  };
}
