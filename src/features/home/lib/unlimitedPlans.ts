import type { CatalogueEntry, Destination, PlanOption } from '@/services/catalogue/catalogueTypes';
import { findEntry } from '../../destinations/lib/catalogueLogic';

/** Ported from ../Avealo/lib/unlimited-plans.ts: best sellers first. Only those selling unlimited data are shown. */
const FEATURED = [
  'italy',
  'france',
  'switzerland',
  'spain',
  'germany',
  'greece',
  'united-kingdom',
  'usa',
  'japan',
];

export type UnlimitedOffer = {
  planId: string;
  slug: string;
  name: string;
  countryCode: string | null;
  /** US cents. */
  priceMinor: number;
  includesCalls: boolean;
};

/** The offers for one trip length, one per destination. */
export type UnlimitedGroup = { days: number; offers: UnlimitedOffer[] };

/** The cheapest unlimited plan per destination and trip length, shortest trip first. Plans without expiry are left out. */
export function groupUnlimited(destinations: Destination[]): UnlimitedGroup[] {
  const groups = new Map<number, UnlimitedOffer[]>();
  for (const { slug, name, countryCode, plans } of destinations) {
    const cheapest = new Map<number, PlanOption>();
    for (const plan of plans) {
      if (plan.dataMb !== null || plan.validityDays === null) continue;
      const current = cheapest.get(plan.validityDays);
      if (!current || plan.priceMinor < current.priceMinor) cheapest.set(plan.validityDays, plan);
    }
    for (const [days, { id, priceMinor, includesCalls }] of cheapest) {
      const offer = { planId: id, slug, name, countryCode, priceMinor, includesCalls };
      groups.set(days, [...(groups.get(days) ?? []), offer]);
    }
  }
  return [...groups].map(([days, offers]) => ({ days, offers })).sort((a, b) => a.days - b.days);
}

/** One request per featured destination on sale. One that fails is left out; the others still show. */
export async function loadUnlimited(
  entries: CatalogueEntry[],
  getDestination: (slug: string) => Promise<Destination>,
): Promise<UnlimitedGroup[]> {
  const featured = FEATURED.flatMap((slug) => findEntry(entries, slug) ?? []);
  const results = await Promise.allSettled(featured.map((entry) => getDestination(entry.slug)));
  return groupUnlimited(results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])));
}
