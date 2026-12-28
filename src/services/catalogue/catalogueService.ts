import { getMessages } from '@/i18n';
import { ApiError, apiRequest } from '../api/apiClient';
import type { CatalogueEntry, Destination } from './catalogueTypes';

/** Prices rarely change; checkout catches the ones that do (409 CONFLICT). */
const CACHE_MS = 10 * 60 * 1000;

/** A plan length Avealo doesn't sell, even when the API still sends it. */
const UNSOLD_DAYS = 14;

type Cached<T> = { value: T; at: number };
let catalogueCache: Cached<CatalogueEntry[]> | null = null;
const destinationCache = new Map<string, Cached<Destination>>();

const fresh = <T>(cached: Cached<T> | null | undefined): cached is Cached<T> =>
  Boolean(cached && Date.now() - cached.at < CACHE_MS);

/** A 200 that isn't the API's answer, e.g. a hotel Wi-Fi login page. */
const unreadable = () => new ApiError(502, 'INVALID_RESPONSE', getMessages().common.somethingWrong);

/** Calls to the public catalogue endpoints. No sign-in needed. */
export const catalogueService = {
  /**
   * GET /catalogue/ — every destination on sale, most popular first.
   * Errors: 429 TOO_MANY_REQUESTS, 503 CATALOGUE_UNAVAILABLE.
   */
  async getCatalogue({ force = false } = {}): Promise<CatalogueEntry[]> {
    if (!force && fresh(catalogueCache)) return catalogueCache.value;
    const value = await apiRequest<CatalogueEntry[]>('/catalogue/');
    if (!Array.isArray(value)) throw unreadable();
    catalogueCache = { value, at: Date.now() };
    return value;
  },

  /**
   * GET /catalogue/{slug}/ — a destination with its countries and plans.
   * Errors: as above, and 404 NOT_FOUND for unknown slugs.
   */
  async getDestination(slug: string, { force = false } = {}): Promise<Destination> {
    const cached = destinationCache.get(slug);
    if (!force && fresh(cached)) return cached.value;
    const answer = await apiRequest<Destination>(`/catalogue/${encodeURIComponent(slug)}/`);
    if (!Array.isArray(answer?.plans) || !Array.isArray(answer.coverage)) throw unreadable();
    const value = { ...answer, plans: answer.plans.filter((plan) => plan.validityDays !== UNSOLD_DAYS) };
    // A destination on sale without plans means they couldn't be loaded: ask again next time.
    if (value.plans.length) destinationCache.set(slug, { value, at: Date.now() });
    else destinationCache.delete(slug);
    return value;
  },

  /** Forget a destination's cached plans, e.g. after checkout says a price has changed. */
  invalidateDestination(slug: string) {
    destinationCache.delete(slug);
  },
};
