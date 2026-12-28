import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { Destination } from '@/services/catalogue/catalogueTypes';
import {
  defaultPlan,
  faqsFor,
  introFor,
  isPurchasablePlanId,
  planFacts,
  searchCoverage,
  sortPlans,
} from '../lib/catalogueLogic';
import { durationKey, groupByDuration, planInDuration, type DurationGroup } from '../lib/planDuration';
import { errorMessage } from './useCatalogue';

/** `initialPlanId` preselects a plan, if the destination still sells it. */
export function useDestinationDetailViewModel(slug: string, initialPlanId?: string) {
  const router = useRouter();
  const { t } = useI18n();
  const [entry, setEntry] = useState<Destination | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState(initialPlanId);
  const [countryQuery, setCountryQuery] = useState('');

  /** State only changes in the promise callbacks, so the first load can run from an effect. */
  function load(force: boolean) {
    return catalogueService
      .getDestination(slug, { force })
      .then(
        (next) => {
          setEntry(next);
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

  const plans = sortPlans(entry?.plans ?? []);
  const selected = plans.find((plan) => plan.id === selectedId) ?? defaultPlan(plans);
  // Country pages filter by duration; regional and global pages list every plan.
  const durations = entry?.kind === 'country' ? groupByDuration(plans) : [];
  const activeDuration = selected && durations.find((group) => group.key === durationKey(selected));
  // A country page has one row of coverage: the country itself.
  const coverage = entry && entry.kind !== 'country' ? entry.coverage : [];

  return {
    entry,
    durations,
    activeDuration,
    /** The plans to choose from, in the selected duration on country pages. */
    plans: activeDuration?.plans ?? plans,
    /** The destination has a price but no plans came: the server couldn't load them. */
    plansFailed: entry !== null && !plans.length && entry.fromPriceMinor !== null,
    selected,
    facts: entry && selected ? planFacts(entry, selected, t) : [],
    faqs: entry ? faqsFor(entry, t) : [],
    intro: entry ? introFor(entry, t) : '',
    coverage,
    coverageMatches: searchCoverage(coverage, countryQuery),
    countryQuery,
    setCountryQuery,
    canBuy: Boolean(selected && isPurchasablePlanId(selected.id)),
    loading: loading && !entry,
    error: entry ? null : error,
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
    selectDuration: (group: DurationGroup) => setSelectedId(planInDuration(group, selected)?.id),
    buy: () => {
      if (!entry || !selected) return;
      router.push({ pathname: '/checkout/confirm', params: { slug: entry.slug, planId: selected.id } });
    },
  };
}
