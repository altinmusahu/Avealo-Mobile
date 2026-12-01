/**
 * Mirrors the web app's public catalogue types (../Avealo/lib/catalogue.ts).
 * Keep the two in sync: the API returns these shapes as JSON.
 */

export type RegionId =
  | 'europe'
  | 'balkans'
  | 'asia-pacific'
  | 'americas'
  | 'africa'
  | 'middle-east'
  | 'oceania'
  | 'worldwide';

/** country = one country · super = regional plan · global = worldwide plan */
export type PlanKind = 'country' | 'super' | 'global';

/** Only "covered" may be shown as working; "pending" shows as "Awaiting confirmation". */
export type CoverageStatus = 'covered' | 'excluded' | 'pending';

export type CoverageCountry = {
  name: string;
  /** ISO 3166-1 alpha-2, or "XK" for Kosovo. */
  code: string;
  status: CoverageStatus;
  networks?: string[];
  technology?: string;
};

export type FaqItem = { question: string; answer: string };

export type CatalogueEntry = {
  slug: string;
  name: string;
  /** Two-letter code ("CH", "EU"); empty for some provider regions. */
  code: string;
  heroCode?: string;
  region: RegionId;
  kind: PlanKind;
  /** Lower = more popular. */
  rank: number;
  /** null with live provider data. */
  priceFrom: string | null;
  providerSlug?: string;
  countryCount?: string;
  tagline?: string;
  intro?: string;
  faqs?: FaqItem[];
  coverage?: CoverageCountry[];
};

export type PlanOption = {
  /** "P123" (country) or "R123" (regional / global) for live plans. */
  id: string;
  /** null = unlimited */
  dataGb: number | null;
  validityDays: number;
  /** Retail price in US dollars, e.g. "12.90". */
  price: string;
  mostPicked?: boolean;
  details?: {
    name: string;
    kind: 'data' | 'number';
    network: string | null;
    hotspot: boolean | null;
    fairUse: string | null;
    terms: string[];
  };
};

/** GET /catalogue/ */
export type CatalogueResponse = {
  entries: CatalogueEntry[];
  /** true when the provider catalogue failed to load server-side. */
  unavailable: boolean;
};

/** GET /catalogue/{slug}/plans/ */
export type DestinationPlansResponse = {
  entry: CatalogueEntry;
  /** null when the provider failed to return plans for this destination. */
  plans: PlanOption[] | null;
};

/**
 * Where the data came from. "mock" = the API endpoint doesn't exist yet, so the
 * service returned the built-in sample catalogue. Mock plans can't be bought.
 */
export type DataSource = 'live' | 'mock';

export type Catalogue = CatalogueResponse & { source: DataSource };
export type DestinationPlans = DestinationPlansResponse & { source: DataSource };
