import { getLocale, getMessages, LOCALE_META } from '@/i18n';
import type { EsimSummary } from '@/services/account/accountTypes';
import type { EsimStatus, OrderStatus } from '@/services/checkout/checkoutTypes';

/** "512 MB", "1.5 GB" in the app's language ("1,5 Go" in French). */
export function formatData(mb: number) {
  const t = getMessages().catalogue;
  if (mb < 1024) return t.mb(Math.round(mb));
  const gb = mb / 1024;
  const number = new Intl.NumberFormat(LOCALE_META[getLocale()].intl, { maximumFractionDigits: 1 }).format(gb);
  return t.gb(number);
}

export function daysLeft(expiresAt: string | null) {
  if (!expiresAt) return null;
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 86_400_000));
}

/** Data left as 0–1, or null for unlimited plans. */
export function remainingShare(esim: Pick<EsimSummary, 'dataTotalMb' | 'dataUsedMb'>) {
  if (!esim.dataTotalMb) return null;
  return Math.min(1, Math.max(0, 1 - esim.dataUsedMb / esim.dataTotalMb));
}

export const isCurrent = (status: EsimStatus) =>
  status === 'PROVISIONING' || status === 'READY' || status === 'ACTIVE';

type Tone = 'green' | 'blue' | 'amber' | 'grey';

/** Badge colours; the labels are in `t.esims.status` and `t.orderStatus`. */
export const ESIM_TONE: Record<EsimStatus, Tone> = {
  PROVISIONING: 'amber',
  READY: 'blue',
  ACTIVE: 'green',
  DEPLETED: 'grey',
  EXPIRED: 'grey',
  CANCELLED: 'grey',
};

export const ORDER_TONE: Record<OrderStatus, Tone> = {
  PENDING: 'amber',
  PAID: 'blue',
  FULFILLED: 'green',
  PARTIALLY_FULFILLED: 'amber',
  FAILED: 'amber',
  CANCELLED: 'grey',
  REFUNDED: 'grey',
  PARTIALLY_REFUNDED: 'grey',
};

export const TONES: Record<Tone, { color: string; background: string }> = {
  green: { color: '#159568', background: '#d9f4e9' },
  blue: { color: '#203c70', background: '#e3eaf7' },
  amber: { color: '#9a6a00', background: '#fdf1d6' },
  grey: { color: '#536078', background: '#eef0f4' },
};

export { formatDate } from '@/i18n';
