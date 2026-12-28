import { useEffect, useState } from 'react';
import { getMessages } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';

/**
 * A message for any failed request, in the app's language where the app knows
 * the reason; otherwise the server's own message (English for now).
 */
export function errorMessage(error: unknown) {
  const t = getMessages();
  if (!(error instanceof ApiError) || error.code === 'NETWORK_ERROR') return t.common.networkError;
  if (error.status === 429) {
    return error.retryAfterSeconds ? t.common.tooManyAttemptsIn(error.retryAfterSeconds) : t.common.tooManyAttempts;
  }
  if (error.code === 'CATALOGUE_UNAVAILABLE') return t.catalogue.unavailable;
  return error.message;
}

/** Always the same array, so effects that depend on the entries don't run on every render. */
const NONE: CatalogueEntry[] = [];

/** Loads the catalogue (cached in the service) with loading, error and pull-to-refresh state. */
export function useCatalogue() {
  const [entries, setEntries] = useState<CatalogueEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  /** Fetches and stores the result; state only changes in the promise callbacks. */
  function fetchCatalogue(force: boolean) {
    return catalogueService
      .getCatalogue({ force })
      .then(
        (next) => {
          setEntries(next);
          setError(null);
        },
        (err) => setError(errorMessage(err)),
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    fetchCatalogue(false);
  }, []);

  return {
    entries: entries ?? NONE,
    loading: loading && !entries,
    error: entries ? null : error,
    refreshing,
    refresh: () => {
      setRefreshing(true);
      fetchCatalogue(true);
    },
    retry: () => {
      setLoading(true);
      fetchCatalogue(true);
    },
  };
}
