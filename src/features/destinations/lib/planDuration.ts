import type { Messages } from '@/i18n';
import type { PlanOption } from '@/services/catalogue/catalogueTypes';
import { daysLabel } from './catalogueLogic';

/** Ported from ../Avealo/lib/plan-duration.ts. Unlimited data and "no expiry" are different things. */
export type DurationKey = `days-${number}` | 'no-expiry' | 'unlimited';

export type DurationGroup = { key: DurationKey; days: number | null; plans: PlanOption[] };

export function durationKey(plan: PlanOption): DurationKey {
  if (plan.dataMb === null) return 'unlimited';
  return plan.validityDays === null ? 'no-expiry' : `days-${plan.validityDays}`;
}

const rank = ({ key, days }: DurationGroup) =>
  key === 'unlimited' ? Number.POSITIVE_INFINITY : (days ?? Number.MAX_SAFE_INTEGER);

/** Only the durations really on sale: shortest first, then "No expiry", then "Unlimited data". */
export function groupByDuration(plans: PlanOption[]): DurationGroup[] {
  const groups = new Map<DurationKey, DurationGroup>();
  for (const plan of plans) {
    const key = durationKey(plan);
    const group = groups.get(key);
    if (group) group.plans.push(plan);
    else groups.set(key, { key, days: plan.validityDays, plans: [plan] });
  }
  return [...groups.values()].sort((a, b) => rank(a) - rank(b));
}

export const durationLabel = (group: DurationGroup, t: Messages) =>
  group.key === 'unlimited' ? t.destination.unlimitedData : daysLabel(group.days, t);

/** The plan to select in another duration: the same size and calls type if offered, else the first one. */
export function planInDuration(group: DurationGroup, current?: PlanOption): PlanOption | undefined {
  return (
    group.plans.find((plan) => plan.id === current?.id) ??
    group.plans.find(
      (plan) => plan.dataMb === current?.dataMb && plan.includesCalls === current?.includesCalls,
    ) ??
    group.plans[0]
  );
}
