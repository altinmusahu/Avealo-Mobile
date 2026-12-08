import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { DestinationPlans } from '@/services/catalogue/catalogueTypes';
import {
  defaultPlan,
  faqsFor,
  introFor,
  isPurchasablePlanId,
  planFacts,
  sortPlans,
} from '../lib/catalogueLogic';
import { errorMessage } from './useCatalogue';

export function useDestinationDetailViewModel(slug: string) {
  const router = useRouter();
  const { t } = useI18n();
  const [data, setData] = useState<DestinationPlans | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();

  /** State only changes in the promise callbacks, so the first load can run from an effect. */
  function load(force: boolean) {
    return catalogueService
      .getPlans(slug, { force })
      .then(
        (next) => {
          setData(next);
          setError(null);
          setNotFound(false);
        },
        (err) => {
          if (err instanceof ApiError && err.code === 'NOT_FOUND') setNotFound(true);
          else setError(errorMessage(err));
        },
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const entry = data?.entry ?? null;
  const live = data?.source === 'live';
  const plans = sortPlans(data?.plans ?? []);
  const selected = plans.find((plan) => plan.id === selectedId) ?? defaultPlan(plans);
  const coverage = entry?.kind !== 'country' ? (entry?.coverage ?? []) : [];

  return {
    entry,
    plans,
    /** null = the provider failed to return plans; [] = nothing sold here. */
    plansUnavailable: data !== null && data.plans === null,
    selected,
    facts: entry && selected ? planFacts(entry, selected, t) : [],
    faqs: entry ? faqsFor(entry, live, t) : [],
    intro: entry ? introFor(entry, t) : '',
    coverage,
    pendingCoverage: coverage.some((country) => country.status === 'pending'),
    isPreview: data?.source === 'mock',
    canBuy: Boolean(live && selected && isPurchasablePlanId(selected.id)),
    loading: loading && !data,
    error: data ? null : error,
    notFound,
    refreshing,
    refresh: () => {
      setRefreshing(true);
      load(true);
    },
    retry: () => {
      setLoading(true);
      load(true);
    },
    selectPlan: setSelectedId,
    buy: () => {
      if (!entry || !selected) return;
      router.push({ pathname: '/checkout/confirm', params: { slug: entry.slug, planId: selected.id } });
    },
  };
}
