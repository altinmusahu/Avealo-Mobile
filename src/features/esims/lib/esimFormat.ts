import type { Messages } from '@/i18n';
import type { EsimSummary } from '@/services/account/accountTypes';
import type { EsimStatus, OrderStatus } from '@/services/checkout/checkoutTypes';
import { daysLabel, planSizeLabel } from '../../destinations/lib/catalogueLogic';

export function daysLeft(expiresAt: string | null) {
  if (!expiresAt) return null;
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 86_400_000));
}

type Validity = Pick<EsimSummary, 'validityDays' | 'expiresAt'>;

/** A top-up can run past the plan's own number of days; then only the end date is right. */
function outlastsPlan({ validityDays, expiresAt }: Validity) {
  const left = daysLeft(expiresAt);
  return left !== null && validityDays !== null && left > validityDays;
}

/** "30 days", "No expiry", or the days left when a top-up runs past the plan. */
export const validityText = (esim: Validity, t: Messages) =>
  outlastsPlan(esim) ? t.esims.daysLeft(daysLeft(esim.expiresAt) ?? 0) : daysLabel(esim.validityDays, t);

/** "Japan · 10 GB · 30 days", for an eSIM in use. The screen shows its days left on another line. */
export const planSummary = (esim: Validity & Pick<EsimSummary, 'planName' | 'dataTotalMb'>, t: Messages) =>
  [
    esim.planName,
    planSizeLabel(esim.dataTotalMb, t),
    ...(outlastsPlan(esim) ? [] : [daysLabel(esim.validityDays, t)]),
  ].join(' · ');

/** Data left as 0–1, or null for unlimited plans. */
export function remainingShare(esim: Pick<EsimSummary, 'dataTotalMb' | 'dataUsedMb'>) {
  if (esim.dataTotalMb === null) return null;
  if (esim.dataTotalMb <= 0) return 0;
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

export { formatData, formatDate } from '@/i18n';
