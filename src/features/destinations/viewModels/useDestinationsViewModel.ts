import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import {
  FEATURED_REGION_SLUGS,
  hasPrices,
  inKind,
  inRegion,
  matchesQuery,
  popularEntries,
  SORTS,
  sortEntries,
  type KindFilter,
  type RegionFilter,
  type SortKey,
} from '../lib/catalogueLogic';
import { useCatalogue } from './useCatalogue';

type Options = { initialQuery?: string; initialKind?: KindFilter };

export function useDestinationsViewModel({ initialQuery = '', initialKind = 'all' }: Options = {}) {
  const router = useRouter();
  const catalogue = useCatalogue();
  const [query, setQuery] = useState(initialQuery);
  const [region, setRegion] = useState<RegionFilter>('all');
  const [kind, setKind] = useState<KindFilter>(initialKind);
  const [sort, setSort] = useState<SortKey>('popular');

  const { entries } = catalogue;
  const priced = hasPrices(entries);
  // "Lowest price" only makes sense when the backend sends prices.
  const sorts = priced ? SORTS : SORTS.filter((option) => option.id !== 'price');
  const activeSort = sorts.some((option) => option.id === sort) ? sort : 'popular';

  const matches = sortEntries(
    entries.filter((entry) => inRegion(entry, region) && inKind(entry, kind) && matchesQuery(entry, query)),
    activeSort,
  );
  const countries = matches.filter((entry) => entry.kind === 'country');
  const regional = matches.filter((entry) => entry.kind !== 'country');
  const filtered = Boolean(query.trim()) || region !== 'all' || kind !== 'all';
  const popular = filtered ? [] : popularEntries(entries);

  return {
    ...catalogue,
    query,
    region,
    kind,
    sort: activeSort,
    sorts,
    popular,
    /** Europe, Balkans, Asia, Middle East, Americas, Africa, Global — in the current sort order. */
    featuredRegional: regional.filter((entry) => FEATURED_REGION_SLUGS.has(entry.slug)),
    /** Any other regional plans the provider sells. */
    otherRegional: regional.filter((entry) => !FEATURED_REGION_SLUGS.has(entry.slug)),
    countries,
    resultCount: matches.length,
    filtered,
    isEmpty: !catalogue.loading && !catalogue.error && matches.length === 0,
    setQuery,
    setRegion,
    setKind,
    setSort,
    clearFilters: () => {
      setQuery('');
      setRegion('all');
      setKind('all');
      setSort('popular');
    },
    openEntry: (entry: CatalogueEntry) =>
      router.push({ pathname: '/destination/[slug]', params: { slug: entry.slug } }),
  };
}
