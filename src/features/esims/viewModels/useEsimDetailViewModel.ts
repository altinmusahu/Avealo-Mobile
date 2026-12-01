import { useEffect, useState } from 'react';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import type { EsimDetail } from '@/services/account/accountTypes';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';

const PROVISIONING_POLL_MS = 5000;

export function useEsimDetailViewModel(id: string) {
  const [esim, setEsim] = useState<EsimDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCodes, setShowCodes] = useState(false);

  /** State only changes in the promise callbacks, so it can run from an effect. */
  function load() {
    return accountService
      .getEsim(id)
      .then(
        (next) => {
          setEsim(next);
          setError(null);
        },
        (err) => {
          if (err instanceof ApiError && (err.code === 'NOT_FOUND' || err.isMissingEndpoint)) setNotFound(true);
          else setError(errorMessage(err));
        },
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const provisioning = esim?.status === 'PROVISIONING';
  useEffect(() => {
    if (!provisioning) return;
    const timer = setInterval(() => load(), PROVISIONING_POLL_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provisioning]);

  return {
    esim,
    loading: loading && !esim,
    error: esim ? null : error,
    notFound,
    refreshing,
    /** Install codes are shown straight away until the eSIM is in use; after that behind a toggle. */
    codesVisible: esim?.status === 'READY' || showCodes,
    toggleCodes: () => setShowCodes((value) => !value),
    refresh: () => {
      setRefreshing(true);
      load();
    },
    retry: () => {
      setLoading(true);
      load();
    },
  };
}
