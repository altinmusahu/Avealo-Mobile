import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { CatalogueEntry, PlanKind } from '@/services/catalogue/catalogueTypes';
import { inKind, matchesQuery, popularEntries, sortEntries } from '../../destinations/lib/catalogueLogic';
import { useCatalogue } from '../../destinations/viewModels/useCatalogue';

export const HOME_CATEGORIES: { id: PlanKind; label: string }[] = [
  { id: 'country', label: 'Country' },
  { id: 'super', label: 'Regional' },
  { id: 'global', label: 'Global' },
];

const SEARCH_RESULTS = 6;
const TOP_COUNTRIES = 5;

export function useHomeViewModel() {
  const router = useRouter();
  const catalogue = useCatalogue();
  const [category, setCategory] = useState<PlanKind>('country');
  const [query, setQuery] = useState('');

  const inCategory = sortEntries(
    catalogue.entries.filter((entry) => inKind(entry, category)),
    'popular',
  );
  const searching = Boolean(query.trim());
  const matches = searching ? inCategory.filter((entry) => matchesQuery(entry, query)) : [];
  const popular = category === 'country' ? popularEntries(catalogue.entries) : [];
  const popularSlugs = new Set(popular.map((entry) => entry.slug));

  function openDestinations(params: { q?: string; kind?: PlanKind } = {}) {
    router.push({ pathname: '/destinations', params });
  }

  return {
    ...catalogue,
    category,
    query,
    searching,
    results: matches.slice(0, SEARCH_RESULTS),
    moreResults: Math.max(0, matches.length - SEARCH_RESULTS),
    popular,
    /** Country tab: the next most popular after the photo cards. Other tabs: every plan of that kind. */
    list:
      category === 'country'
        ? inCategory.filter((entry) => !popularSlugs.has(entry.slug)).slice(0, TOP_COUNTRIES)
        : inCategory,
    setCategory,
    setQuery,
    openEntry: (entry: CatalogueEntry) =>
      router.push({ pathname: '/destination/[slug]', params: { slug: entry.slug } }),
    seeAll: () => openDestinations({ kind: category }),
    searchAll: () => openDestinations({ q: query.trim(), kind: category }),
  };
}
