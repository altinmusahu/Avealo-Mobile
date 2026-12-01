import type { EsimSummary } from '@/services/account/accountTypes';
import type { EsimStatus, OrderStatus } from '@/services/checkout/checkoutTypes';

export function formatData(mb: number) {
  if (mb < 1024) return `${Math.round(mb)} MB`;
  const gb = mb / 1024;
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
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

export const ESIM_STATUS: Record<EsimStatus, { label: string; tone: Tone }> = {
  PROVISIONING: { label: 'Preparing', tone: 'amber' },
  READY: { label: 'Ready to install', tone: 'blue' },
  ACTIVE: { label: 'Active', tone: 'green' },
  DEPLETED: { label: 'Used up', tone: 'grey' },
  EXPIRED: { label: 'Expired', tone: 'grey' },
  CANCELLED: { label: 'Cancelled', tone: 'grey' },
};

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Awaiting payment', tone: 'amber' },
  PAID: { label: 'Paid', tone: 'blue' },
  FULFILLED: { label: 'Delivered', tone: 'green' },
  PARTIALLY_FULFILLED: { label: 'Partly delivered', tone: 'amber' },
  FAILED: { label: 'Failed', tone: 'amber' },
  CANCELLED: { label: 'Cancelled', tone: 'grey' },
  REFUNDED: { label: 'Refunded', tone: 'grey' },
  PARTIALLY_REFUNDED: { label: 'Partly refunded', tone: 'grey' },
};

export const TONES: Record<Tone, { color: string; background: string }> = {
  green: { color: '#159568', background: '#d9f4e9' },
  blue: { color: '#203c70', background: '#e3eaf7' },
  amber: { color: '#9a6a00', background: '#fdf1d6' },
  grey: { color: '#536078', background: '#eef0f4' },
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
