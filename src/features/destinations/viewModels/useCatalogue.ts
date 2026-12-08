import { useEffect, useState } from 'react';
import { getMessages } from '@/i18n';
import { ApiError } from '@/services/api/apiClient';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { Catalogue } from '@/services/catalogue/catalogueTypes';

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
  return error.message;
}

/** Loads the catalogue (cached in the service) with loading, error and pull-to-refresh state. */
export function useCatalogue() {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  /** Fetches and stores the result; state only changes in the promise callbacks. */
  function fetchCatalogue(force: boolean) {
    return catalogueService
      .getCatalogue({ force })
      .then(
        (next) => {
          setCatalogue(next);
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
    entries: catalogue?.entries ?? [],
    /** "mock" while the catalogue endpoint isn't on the backend yet. */
    isPreview: catalogue?.source === 'mock',
    /** The server couldn't load the provider catalogue. */
    unavailable: catalogue?.unavailable ?? false,
    loading: loading && !catalogue,
    error: catalogue ? null : error,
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
