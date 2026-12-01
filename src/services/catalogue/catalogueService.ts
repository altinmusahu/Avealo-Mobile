import { ApiError, apiRequest } from '../api/apiClient';
import { MOCK_CATALOGUE, mockPlans } from './catalogueMock';
import type {
  Catalogue,
  CatalogueResponse,
  DestinationPlans,
  DestinationPlansResponse,
} from './catalogueTypes';

/** The catalogue changes rarely (the server caches MegaEsim for an hour). */
const CACHE_MS = 10 * 60 * 1000;

type Cached<T> = { value: T; at: number };
let catalogueCache: Cached<Catalogue> | null = null;
const plansCache = new Map<string, Cached<DestinationPlans>>();

const fresh = <T>(cached: Cached<T> | null | undefined): cached is Cached<T> =>
  Boolean(cached && Date.now() - cached.at < CACHE_MS);

function warnMock(endpoint: string) {
  if (__DEV__) console.warn(`[catalogue] ${endpoint} is not on the backend yet — using mock data`);
}

/** Calls to the public catalogue endpoints. No sign-in needed. */
export const catalogueService = {
  /** GET /catalogue/ — every destination, country and regional. */
  async getCatalogue({ force = false } = {}): Promise<Catalogue> {
    if (!force && fresh(catalogueCache)) return catalogueCache.value;

    let value: Catalogue;
    try {
      const data = await apiRequest<CatalogueResponse>('/catalogue/');
      value = { ...data, source: 'live' };
    } catch (error) {
      if (!(error instanceof ApiError) || !error.isMissingEndpoint) throw error;
      warnMock('GET /catalogue/');
      value = { entries: MOCK_CATALOGUE, unavailable: false, source: 'mock' };
    }
    catalogueCache = { value, at: Date.now() };
    return value;
  },

  /** GET /catalogue/{slug}/plans/ — the destination and the plans it sells. Throws NOT_FOUND for unknown slugs. */
  async getPlans(slug: string, { force = false } = {}): Promise<DestinationPlans> {
    const cached = plansCache.get(slug);
    if (!force && fresh(cached)) return cached.value;

    let value: DestinationPlans;
    try {
      const data = await apiRequest<DestinationPlansResponse>(
        `/catalogue/${encodeURIComponent(slug)}/plans/`,
      );
      value = { ...data, source: 'live' };
    } catch (error) {
      if (!(error instanceof ApiError) || !error.isMissingEndpoint) throw error;
      warnMock('GET /catalogue/{slug}/plans/');
      const entry = MOCK_CATALOGUE.find((item) => item.slug === slug);
      if (!entry) throw new ApiError(404, 'NOT_FOUND', 'Destination not found');
      value = { entry, plans: mockPlans(entry), source: 'mock' };
    }
    plansCache.set(slug, { value, at: Date.now() });
    return value;
  },

  /** Forget cached plans, e.g. after checkout says a plan is no longer sold. */
  invalidatePlans(slug?: string) {
    if (slug) plansCache.delete(slug);
    else plansCache.clear();
  },
};
