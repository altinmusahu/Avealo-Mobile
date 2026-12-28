import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { catalogueService } from '@/services/catalogue/catalogueService';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { loadUnlimited, type UnlimitedGroup, type UnlimitedOffer } from '../lib/unlimitedPlans';

const MAX_OFFERS = 8;
/** The trip length shown first, when it's on sale. */
const DEFAULT_DAYS = 7;

/** Loads after the catalogue is on screen; until then, and when nothing is on sale, `active` is undefined. */
export function useUnlimitedPlans(entries: CatalogueEntry[]) {
  const router = useRouter();
  const [groups, setGroups] = useState<UnlimitedGroup[]>([]);
  const [days, setDays] = useState(DEFAULT_DAYS);

  useEffect(() => {
    if (!entries.length) return;
    let current = true;
    loadUnlimited(entries, catalogueService.getDestination).then((next) => {
      if (current) setGroups(next);
    });
    return () => {
      current = false;
    };
  }, [entries]);

  const active = groups.find((group) => group.days === days) ?? groups[0];

  return {
    tripLengths: groups.map((group) => group.days),
    active: active && { days: active.days, offers: active.offers.slice(0, MAX_OFFERS) },
    setDays,
    openOffer: (offer: UnlimitedOffer) =>
      router.push({ pathname: '/destination/[slug]', params: { slug: offer.slug, planId: offer.planId } }),
    seeAll: () => router.push('/destinations'),
  };
}
