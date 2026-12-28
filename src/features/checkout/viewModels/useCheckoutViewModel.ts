import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { getMessages, useI18n } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { CatalogueEntry, PlanOption } from '@/services/catalogue/catalogueTypes';
import { checkoutService } from '@/services/checkout/checkoutService';
import { useCurrency } from '@/state/currency';
import { useSession } from '@/state/session';
import { isPurchasablePlanId } from '../../destinations/lib/catalogueLogic';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { usePayment } from './usePayment';

export function useCheckoutViewModel(slug: string, planId: string) {
  const router = useRouter();
  const { t } = useI18n();
  const { usdPrice } = useCurrency();
  const { setReturnTo } = useSession();
  const [entry, setEntry] = useState<CatalogueEntry | null>(null);
  const [plan, setPlan] = useState<PlanOption | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** The plan isn't sold any more (or never was). */
  const [planGone, setPlanGone] = useState(false);
  const [error, setError] = useState<string>();
  /** The new price in US cents, after the server refused the one shown. */
  const [changedPrice, setChangedPrice] = useState<number | null>(null);

  const payment = usePayment({
    onPaid: (order) => router.replace({ pathname: '/checkout/return', params: order }),
    onError: handleError,
  });

  /** Returns the plan as sold now. State only changes in the promise callbacks, so it can run from an effect. */
  function load(force = false): Promise<PlanOption | null> {
    return catalogueService
      .getDestination(slug, { force })
      .then(
        (destination) => {
          const match = destination.plans.find((option) => option.id === planId) ?? null;
          // On sale but no plans at all: the server couldn't load them. That doesn't mean this one is gone.
          const failed = !destination.plans.length && destination.fromPriceMinor !== null;
          setEntry(destination);
          setPlan(match);
          setPlanGone(!failed && (!match || !isPurchasablePlanId(planId)));
          setLoadError(failed ? getMessages().destination.plansUnavailable : null);
          return match;
        },
        (err) => {
          if (err instanceof ApiError && err.code === 'NOT_FOUND') setPlanGone(true);
          else setLoadError(errorMessage(err));
          return null;
        },
      )
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, planId]);

  function pay() {
    if (!plan) return;
    setError(undefined);
    setChangedPrice(null);
    payment.pay(plan, () =>
      checkoutService.startCheckout({
        planId: plan.id,
        destination: slug,
        priceMinor: plan.priceMinor,
        method: 'other',
      }),
    );
  }

  async function handleError(err: unknown) {
    if (!(err instanceof ApiError)) {
      setError(errorMessage(err));
      return;
    }
    if (err.code === 'UNAUTHORIZED') {
      // The API client has already signed the user out; come back here after logging in.
      setReturnTo({ pathname: '/checkout/confirm', params: { slug, planId } });
    } else if (err.code === 'NOT_FOUND') {
      catalogueService.invalidateDestination(slug);
      setPlanGone(true);
    } else if (err.code === 'CONFLICT') {
      // The price changed. Show the new one; only the customer can confirm it, by tapping Pay again.
      catalogueService.invalidateDestination(slug);
      const current = await load(true);
      if (!current) return;
      if (current.priceMinor === plan?.priceMinor) setError(getMessages().checkout.unavailable);
      else setChangedPrice(current.priceMinor);
    } else {
      setError(err.status >= 500 ? getMessages().checkout.unavailable : errorMessage(err));
    }
  }

  const info =
    changedPrice !== null
      ? t.checkout.priceChanged(usdPrice(changedPrice))
      : payment.ended === 'cancelled'
        ? t.checkout.payment.cancelled
        : payment.ended === 'dismissed'
          ? t.checkout.payment.notCompleted
          : null;

  return {
    entry,
    plan,
    loading,
    loadError,
    planGone,
    error,
    /** Neutral note: the price changed, or the sheet closed without paying. */
    info,
    submitting: payment.submitting,
    paymentSheet: payment.sheet,
    pay,
    retry: () => {
      setLoading(true);
      load();
    },
    backToDestination: () =>
      router.replace({ pathname: '/destination/[slug]', params: { slug } }),
  };
}
