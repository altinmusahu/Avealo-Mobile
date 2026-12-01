/**
 * Capital positions for the country maps in the destination hero.
 *
 * mapCapitals.json is a copy of ../Avealo/lib/map-capitals.json: code →
 * { name, x, y }, where x / y are percentages of the square map box (the same
 * box as the 200×200 outline). To refresh it after the website changes:
 *
 *   cp ../Avealo/lib/map-capitals.json src/features/destinations/lib/mapCapitals.json
 */
import type { CatalogueEntry } from '@/services/catalogue/catalogueTypes';
import capitals from './mapCapitals.json';

export type Capital = { name: string; x: number; y: number };

const CAPITALS = capitals as Record<string, Capital | undefined>;

/** The capital, or null when the country has none listed (the pin then sits in the middle). */
export const capitalFor = (code: string): Capital | null => CAPITALS[code.toLowerCase()] ?? null;

/** Only single countries get a map; regional and global plans show a globe. */
export const hasCountryMap = (entry: Pick<CatalogueEntry, 'kind' | 'code'>) =>
  entry.kind === 'country' && /^[a-z]{2}$/i.test(entry.code);
