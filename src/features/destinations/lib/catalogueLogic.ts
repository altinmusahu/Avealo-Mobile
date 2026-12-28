/**
 * Catalogue rules shared by the home, destinations and detail screens.
 * Ported from the web app so both behave the same:
 *   ../Avealo/lib/catalogue.ts                     planFacts, labels
 *   ../Avealo/lib/destination-presentation.ts      search, photos
 *   ../Avealo/components/plans/PlanSelection.tsx   the plan selected first
 *   ../Avealo/server/modules/catalogue/plan-id.ts  PLAN_ID_PATTERN
 */
import { SITE_URL } from '@/config/env';
import { formatData, type Messages } from '@/i18n';
import type {
  CatalogueEntry,
  CoverageCountry,
  PlanKind,
  PlanOption,
  RegionId,
} from '@/services/catalogue/catalogueTypes';

// ─── Filters ────────────────────────────────────────────────────────────────

export type RegionFilter = RegionId | 'all';
export type KindFilter = 'all' | PlanKind;
export type SortKey = 'popular' | 'price' | 'name';

/** Filter chips, in order; labels are in `t.catalogue.regions` / `kinds` / `sorts`. */
export const REGIONS = ['all', 'europe', 'asia-pacific', 'americas', 'africa', 'middle-east', 'oceania'] as const satisfies readonly RegionFilter[];

export const KINDS: readonly KindFilter[] = ['all', 'country', 'super', 'global'];

export const SORTS: readonly SortKey[] = ['popular', 'price', 'name'];

/** The "Popular" row, as on the web. */
export const POPULAR_SLUGS = ['switzerland', 'italy', 'turkey', 'france'];

/** Regional and global plans shown as large highlight cards on the Explore screen. */
export const FEATURED_REGION_SLUGS = new Set([
  'europe-plus',
  'asia-pacific',
  'north-america',
  'middle-east',
  'latin-america',
  'africa',
  'global',
]);

/** Balkan countries count as Europe; global plans show under every region. */
export const inRegion = (entry: CatalogueEntry, region: RegionFilter) =>
  region === 'all' ||
  entry.region === region ||
  (region === 'europe' && entry.region === 'balkans') ||
  entry.kind === 'global';

export const inKind = (entry: CatalogueEntry, kind: KindFilter) =>
  kind === 'all' || entry.kind === kind;

export const normalizeDestination = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Name, code, slug and a few aliases ("USA", "Turkey"). An empty search matches everything. */
export function matchesDestination(entry: CatalogueEntry, query: string) {
  const alias =
    entry.slug === 'usa' ? 'USA United States America' : entry.slug === 'turkey' ? 'Turkey Turkiye' : '';
  return normalizeDestination(
    `${entry.name} ${entry.countryCode ?? ''} ${entry.slug.replace(/-/g, ' ')} ${alias}`,
  ).includes(normalizeDestination(query));
}

/** The covered countries whose name or code matches. */
export function searchCoverage(countries: CoverageCountry[], query: string) {
  const wanted = normalizeDestination(query);
  return countries.filter((country) => normalizeDestination(`${country.name} ${country.code}`).includes(wanted));
}

/** The API lists the most popular first, so "popular" keeps its order (sorting is stable). */
export function sortEntries(entries: CatalogueEntry[], sort: SortKey) {
  if (sort === 'name') return [...entries].sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'price') {
    const price = (entry: CatalogueEntry) => entry.fromPriceMinor ?? Number.MAX_SAFE_INTEGER;
    return [...entries].sort((a, b) => price(a) - price(b));
  }
  return entries;
}

export function findEntry(entries: CatalogueEntry[], slug: string) {
  return entries.find((entry) => entry.slug === slug) ?? null;
}

export function popularEntries(entries: CatalogueEntry[]) {
  return POPULAR_SLUGS.flatMap((slug) => findEntry(entries, slug) ?? []);
}

// ─── Labels ─────────────────────────────────────────────────────────────────

/** The code of the flag to show: the country's, or Europe's for the main Europe plan. null = a globe. */
export const flagCodeOf = (entry: Pick<CatalogueEntry, 'slug' | 'countryCode'>) =>
  entry.countryCode ?? (entry.slug === 'europe-plus' ? 'EU' : null);

export const kindLabel = (entry: CatalogueEntry, t: Messages) => t.catalogue.kindLabel[entry.kind];

/** `price` formats US cents in the customer's currency (useCurrency). */
export function entrySubtitle(entry: CatalogueEntry, t: Messages, price: (usdMinor: number) => string) {
  const parts: string[] = [];
  if (entry.kind !== 'country') parts.push(t.common.countries(entry.countries));
  if (entry.fromPriceMinor !== null) parts.push(t.common.from(price(entry.fromPriceMinor)));
  return parts.join(' · ') || t.catalogue.regionTitle[entry.region];
}

export function introFor(entry: CatalogueEntry, t: Messages) {
  if (entry.kind === 'country') return t.destination.introCountry(entry.name);
  const phrase = t.catalogue.regionPhrase[entry.kind === 'global' ? 'worldwide' : entry.region];
  return t.destination.introRegional(t.common.countries(entry.countries), phrase);
}

// ─── Plans ──────────────────────────────────────────────────────────────────

/** "100 MB", "5 GB", "Unlimited" */
export const planSizeLabel = (dataMb: number | null, t: Messages) =>
  dataMb === null ? t.common.unlimited : formatData(dataMb);

/** "30 days", "No expiry" */
export const daysLabel = (days: number | null, t: Messages) =>
  days === null ? t.common.noExpiry : t.common.days(days);

const orLast = (value: number | null) => value ?? Number.MAX_SAFE_INTEGER;

/** Smallest data first, unlimited last; within a size the shortest first, "No expiry" last. */
export const sortPlans = (plans: PlanOption[]) =>
  [...plans].sort(
    (a, b) =>
      orLast(a.dataMb) - orLast(b.dataMb) ||
      orLast(a.validityDays) - orLast(b.validityDays) ||
      a.priceMinor - b.priceMinor,
  );

/** A sensible first choice: 5 GB for 30 days, or the nearest thing to it. */
export function defaultPlan(plans: PlanOption[]): PlanOption | undefined {
  const data = plans.filter((plan) => !plan.includesCalls);
  return (
    data.find((plan) => plan.dataMb === 5120 && plan.validityDays === 30) ??
    data.find((plan) => plan.dataMb === 5120) ??
    data.find((plan) => (plan.dataMb ?? 0) >= 1024) ??
    plans[0]
  );
}

const PLAN_ID_PATTERN = /^esim-\d+-(?:\d+mb|unlimited)-(?:\d+d|noexpiry)(?:-\d+v\d+s)?$/;

/** The ids the checkout API accepts. */
export const isPurchasablePlanId = (id: string) => PLAN_ID_PATTERN.test(id);

/** One row under "Plan details". `null` = not confirmed yet. */
export type PlanFact = { label: string; value: string | null };

export function planFacts(entry: CatalogueEntry, plan: PlanOption, t: Messages): PlanFact[] {
  const f = t.facts;
  const facts: PlanFact[] = [
    { label: f.whenItStarts, value: f.startsOnConnect(entry.kind === 'country' ? entry.name : f.aCoveredCountry) },
    {
      label: f.validity,
      value: plan.validityDays === null ? f.validityNoExpiry : f.validityValue(daysLabel(plan.validityDays, t)),
    },
    { label: f.callsTexts, value: plan.includesCalls ? f.includesNumber : f.dataOnly },
    { label: f.topUps, value: f.topUpsValue },
    // The API doesn't send these, so they're never guessed.
    { label: f.hotspot, value: null },
  ];
  if (plan.dataMb === null) facts.push({ label: f.fairUse, value: null });
  return facts;
}

export type FaqItem = { question: string; answer: string };

export function faqsFor(entry: CatalogueEntry, t: Messages): FaqItem[] {
  const q = t.faq;
  return [
    { question: q.whereQ, answer: entry.kind === 'country' ? q.whereCountryA(entry.name) : q.whereRegionalA },
    { question: q.allowanceQ, answer: q.allowanceA },
    { question: q.callsQ, answer: q.callsA },
  ];
}

// ─── Images ─────────────────────────────────────────────────────────────────

const DESTINATION_PHOTOS = new Set(['france', 'germany', 'greece', 'italy', 'spain', 'switzerland', 'turkey']);
const REGION_PHOTOS: Record<string, string> = { 'europe-plus': 'italy' };

/**
 * The destination photo (2400px originals on the site), resized by the site's
 * Next.js image optimiser: ~30 KB WebP instead of ~500 KB JPEG.
 * `width` must be one of Next's sizes (640, 750, 828, 1080, 1200…).
 * null = no photo for this destination; show the app's default background.
 */
export function destinationPhotoUri(entry: CatalogueEntry, width: 640 | 828 | 1080 = 640) {
  let path: string | null = null;
  if (entry.slug === 'global') path = '/images/flight.jpg';
  else {
    const slug = REGION_PHOTOS[entry.slug] ?? entry.slug;
    if (DESTINATION_PHOTOS.has(slug)) path = `/images/destinations/${slug}.jpg`;
  }
  return path ? `${SITE_URL}/_next/image/?url=${encodeURIComponent(path)}&w=${width}&q=75` : null;
}
