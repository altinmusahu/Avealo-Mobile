import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { ApiError } from '@/services/api/apiClient';
import { accountService } from '@/services/account/accountService';
import type { OrderSummary } from '@/services/account/accountTypes';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import { useNotice } from '../components/Notice';
import { openSite, SITE_LINKS } from '../lib/accountLogic';

const ORDER_LIMIT = 20;

export function useOrdersViewModel() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** GET /users/me/orders/ isn't on the backend yet. */
  const [unavailable, setUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const { notice, show } = useNotice();

  function load() {
    return accountService
      .getOrders(ORDER_LIMIT)
      .then(
        (list) => {
          setOrders(list);
          setError(null);
          setUnavailable(false);
        },
        (err) => {
          if (err instanceof ApiError && err.isMissingEndpoint) setUnavailable(true);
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
  }, []);

  async function downloadInvoice(order: OrderSummary) {
    if (downloading) return;
    setDownloading(order.id);
    try {
      const uri = await accountService.downloadInvoice(order.id, order.orderNumber);
      if (!uri) {
        show('Invoice downloaded');
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: `Invoice ${order.orderNumber}`,
        });
      } else {
        show('Sharing isn’t available on this device.', 'error');
      }
    } catch (err) {
      show(
        err instanceof ApiError && err.status === 404
          ? 'The invoice isn’t available for this order yet.'
          : errorMessage(err),
        'error',
      );
    } finally {
      setDownloading(null);
    }
  }

  return {
    orders,
    loading: loading && orders === null,
    error: orders ? null : error,
    unavailable,
    refreshing,
    downloading,
    notice,
    invoiceLabel: Platform.OS === 'web' ? 'Download invoice' : 'Invoice',
    refresh: () => {
      setRefreshing(true);
      load();
    },
    retry: () => {
      setLoading(true);
      load();
    },
    downloadInvoice,
    openOnWeb: () => openSite(SITE_LINKS.esimsOnWeb),
  };
}
