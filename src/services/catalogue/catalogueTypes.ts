/**
 * The public catalogue as the API sends it
 * (../Avealo/server/modules/catalogue/public.ts). Keep the two in sync.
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

/** One item of GET /catalogue/. The list is in order of popularity. */
export type CatalogueEntry = {
  slug: string;
  name: string;
  /** ISO 3166-1 alpha-2, or "XK" for Kosovo; null for regional and global plans. */
  countryCode: string | null;
  kind: PlanKind;
  region: RegionId;
  /** How many countries it covers. */
  countries: number;
  /** The cheapest plan in US cents; null when unknown. */
  fromPriceMinor: number | null;
  currency: 'USD';
};

/** A country the destination covers, with the networks used there by any of its plans. */
export type CoverageCountry = { code: string; name: string; networks: string[] };

export type PlanOption = {
  /** "esim-180-1024mb-7d" */
  id: string;
  /** The API's own (English) description, e.g. "1 GB, 7 days". */
  name: string | null;
  /** null = unlimited data. */
  dataMb: number | null;
  /** null = never expires. Not the same as unlimited data. */
  validityDays: number | null;
  /** Comes with a phone number, calls and SMS. */
  includesCalls: boolean;
  /** The networks this very plan uses, in all its countries. Empty = not confirmed yet. */
  networks: string[];
  /** US cents: what the customer is charged. */
  priceMinor: number;
  currency: 'USD';
};

/** GET /catalogue/{slug}/ */
export type Destination = CatalogueEntry & { coverage: CoverageCountry[]; plans: PlanOption[] };
