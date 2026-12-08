import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getMessages } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import type { OrderDetail, OrderLine } from '@/services/account/accountTypes';
import { ApiError } from '@/services/api/apiClient';
import { oneTapInstallUrl } from '../../checkout/lib/esimInstall';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useNotice } from '../components/Notice';
import { openSite } from '../lib/accountLogic';
import { useOrderAccess } from '../lib/orderAccess';

/** While an eSIM is being issued, check back this often… */
const POLL_MS = 5000;
/** …for at most this long. After that the customer can check again by hand. */
const MAX_POLL_MS = 10 * 60 * 1000;

const SUPPORT_PATH = '/contact/?topic=billing';

/** The eSIM hasn't been delivered yet and is still on its way. */
export const isPreparing = (item: OrderLine) =>
  item.esim === null && (item.status === 'PENDING' || item.status === 'PROCESSING');

/**
 * One order with its eSIMs. Note: `lpaString` is a secret that installs the
 * eSIM. It's shown, copied and opened, but never logged or sent to analytics.
 */
export function useOrderDetailViewModel(id: string | undefined) {
  const router = useRouter();
  const access = useOrderAccess(id ? { pathname: '/order/[id]', params: { id } } : '/account/orders');
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(!id);
  const [unverified, setUnverified] = useState(false);
  /** Polled for 10 minutes and the eSIM still isn't there. */
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const { notice, show } = useNotice();
  const inFlight = useRef(false);
  const pollStartedAt = useRef<number | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /** `background`: a poll. Its failures stay quiet; the last good order stays on screen. */
  function load(background = false) {
    if (!id || inFlight.current) return;
    inFlight.current = true;
    accountService
      .getOrder(id)
      .then(
        (next) => {
          if (!mounted.current) return;
          setOrder(next);
          setError(null);
        },
        (err) => {
          if (!mounted.current) return;
          const problem = access.handle(err);
          if (problem === 'unverified') setUnverified(true);
          // The API's own 404 (unknown id, or someone else's order), not a missing route.
          else if (err instanceof ApiError && err.code === 'NOT_FOUND') setNotFound(true);
          else if (problem === null && !background) setError(errorMessage(err));
        },
      )
      .finally(() => {
        inFlight.current = false;
        if (!mounted.current) return;
        setLoading(false);
        setRefreshing(false);
      });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const preparing = order?.items.some(isPreparing) ?? false;

  // Poll while an eSIM is on its way and this screen is in front; stops when the
  // screen closes or loses focus, and for good after 10 minutes.
  useFocusEffect(
    useCallback(() => {
      if (!preparing || pollTimedOut) return;
      pollStartedAt.current ??= Date.now();
      const timer = setInterval(() => {
        if (Date.now() - (pollStartedAt.current ?? 0) >= MAX_POLL_MS) {
          clearInterval(timer);
          setPollTimedOut(true);
          return;
        }
        load(true);
      }, POLL_MS);
      return () => clearInterval(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [preparing, pollTimedOut]),
  );

  async function copyCode(lpaString: string) {
    await Clipboard.setStringAsync(lpaString);
    show(getMessages().orders.detail.codeCopied);
  }

  async function install(lpaString: string) {
    const url = oneTapInstallUrl(lpaString);
    if (!url) return;
    try {
      await Linking.openURL(url);
    } catch {
      // No details: the URL carries the activation code.
      show(getMessages().orders.detail.installFailed, 'error');
    }
  }

  async function downloadInvoice() {
    if (!order?.invoiceUrl || downloading) return;
    setDownloading(true);
    const t = getMessages().orders;
    try {
      const uri = await accountService.downloadInvoice(order.invoiceUrl, order.orderNumber);
      if (!uri) {
        show(t.downloaded);
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: t.invoiceTitle(order.orderNumber),
        });
      } else {
        show(t.noSharing, 'error');
      }
    } catch (err) {
      if (access.handle(err)) return;
      show(err instanceof ApiError && err.status === 404 ? t.notReady : errorMessage(err), 'error');
    } finally {
      if (mounted.current) setDownloading(false);
    }
  }

  return {
    order,
    loading: loading && order === null,
    error: order ? null : error,
    notFound: notFound && order === null,
    unverified,
    refreshing,
    preparing,
    pollTimedOut,
    downloading,
    notice,
    /** Install links only exist on phones (and iOS 17.4+). */
    canInstall: (lpaString: string) => oneTapInstallUrl(lpaString) !== null,
    refresh: () => {
      // A poll already on its way is as fresh as a new request.
      if (inFlight.current) return;
      setRefreshing(true);
      load();
    },
    retry: () => {
      setLoading(true);
      setError(null);
      load();
    },
    checkAgain: () => {
      pollStartedAt.current = null;
      setPollTimedOut(false);
      load();
    },
    copyCode,
    install,
    downloadInvoice,
    contactSupport: () => openSite(SUPPORT_PATH),
    verifyEmail: access.verifyEmail,
    backToOrders: () => (router.canGoBack() ? router.back() : router.replace('/account/orders')),
  };
}
