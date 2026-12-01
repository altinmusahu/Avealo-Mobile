import { useEffect, useState } from 'react';
import { countryMapService } from '@/services/catalogue/countryMapService';
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import { capitalFor, hasCountryMap, type Capital } from '../lib/countryMaps';

export type CountryMapState =
  /** Regional / global plan, no map for this country, or the map couldn't load. */
  | { status: 'globe' }
  | { status: 'loading' }
  | { status: 'ready'; d: string; capital: Capital | null; cached: boolean };

/** The outline and capital for a destination's hero map. */
export function useCountryMap(entry: Pick<CatalogueEntry, 'kind' | 'code'>): CountryMapState {
  const code = entry.code.toLowerCase();
  const eligible = hasCountryMap(entry);
  // Already in memory (e.g. coming back to the screen): render it straight away, no fade.
  const [loaded, setLoaded] = useState<{ code: string; d: string | null; cached: boolean } | null>(() => {
    const peeked = eligible ? countryMapService.peek(code) : undefined;
    return peeked === undefined ? null : { code, d: peeked, cached: true };
  });

  useEffect(() => {
    if (!eligible) return;
    let active = true;
    countryMapService.getPath(code).then(
      (d) => active && setLoaded((prev) => (prev?.code === code ? prev : { code, d, cached: false })),
      // Offline or server error: show the globe now; the next visit tries again.
      () => active && setLoaded({ code, d: null, cached: false }),
    );
    return () => {
      active = false;
    };
  }, [code, eligible]);

  if (!eligible) return { status: 'globe' };
  if (loaded?.code !== code) return { status: 'loading' };
  if (!loaded.d) return { status: 'globe' };
  return { status: 'ready', d: loaded.d, capital: capitalFor(code), cached: loaded.cached };
}
