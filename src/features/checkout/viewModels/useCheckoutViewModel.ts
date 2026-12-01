import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { ApiError } from '@/services/api/apiClient';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { CatalogueEntry, PlanOption } from '@/services/catalogue/catalogueTypes';
import { checkoutService, testModeOrderId } from '@/services/checkout/checkoutService';
import { useSession } from '@/state/session';
import { isPurchasablePlanId } from '../../destinations/lib/catalogueLogic';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';

/** Where Stripe should send the customer back to (avealo://checkout/return, exp://…/--/checkout/return in Expo Go). */
const returnUrl = () => Linking.createURL('checkout/return');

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
      setTermsError('Please accept the plan terms to continue');
      return;
    }

    setSubmitting(true);
    setError(undefined);
    setTermsError(undefined);

    // On the web, open the tab during the tap so pop-up blockers allow it; it's pointed at Stripe below.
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

      // Stripe in an auth session: it closes by itself when Stripe redirects to returnUrl
      // (once the backend supports it), or when the user closes it. Either way the
      // status screen asks the backend whether the order was paid — never the redirect.
      const result = await WebBrowser.openAuthSessionAsync(checkout.url, returnUrl());
      let sessionId: string | undefined;
      if (result.type === 'success') {
        const { queryParams } = Linking.parse(result.url);
        const value = queryParams?.session_id;
        sessionId = typeof value === 'string' ? value : undefined;
      }
      showStatus({ ...order, sessionId });
    } catch (err) {
      webTab?.close();
      setSubmitting(false);
      handleError(err);
    }
  }

  function handleError(err: unknown) {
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
        setError('Checkout isn’t available right now. Please try again in a few minutes.');
        return;
      case 'TOO_MANY_REQUESTS': {
        const seconds = err.retryAfterSeconds;
        setError(
          seconds
            ? `Too many attempts. Please try again in ${seconds} seconds.`
            : 'Too many attempts. Please wait a moment and try again.',
        );
        return;
      }
      case 'VALIDATION_ERROR':
        if (err.fieldErrors.acceptTerms?.length) {
          setTermsError('Please accept the plan terms to continue');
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
    submitting,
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
