import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { getMessages } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import { ApiError } from '@/services/api/apiClient';
import { errorMessage } from '../../destinations/viewModels/useCatalogue';
import type { NoticeTone } from '../components/Notice';
import type { OrderAccessProblem } from '../lib/orderAccess';

type Options = {
  show: (message: string, tone?: NoticeTone) => void;
  /** Handles 401 / 403 (useOrderAccess); returns null for anything else. */
  handleAccess: (error: unknown) => OrderAccessProblem | null;
};

/** Downloads an invoice PDF and opens the share sheet, one at a time. */
export function useInvoiceDownload({ show, handleAccess }: Options) {
  /** The order whose invoice is being downloaded. */
  const [downloading, setDownloading] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function download(invoiceUrl: string | null, orderNumber: string) {
    if (!invoiceUrl || downloading) return;
    setDownloading(orderNumber);
    const t = getMessages().orders;
    try {
      const uri = await accountService.downloadInvoice(invoiceUrl, orderNumber);
      if (!uri) {
        show(t.downloaded);
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: t.invoiceTitle(orderNumber),
        });
      } else {
        show(t.noSharing, 'error');
      }
    } catch (err) {
      if (handleAccess(err)) return;
      show(err instanceof ApiError && err.status === 404 ? t.notReady : errorMessage(err), 'error');
    } finally {
      if (mounted.current) setDownloading(null);
    }
  }

  return { downloading, download };
}
