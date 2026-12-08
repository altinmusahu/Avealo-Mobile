/**
 * Catalogue rules shared by the home, destinations and detail screens.
 * Ported from the web app so both behave the same:
 *   ../Avealo/lib/catalogue.ts                     planFacts, faqsFor, introFor, kindLabel
 *   ../Avealo/lib/destination-presentation.ts      search, photos
 *   ../Avealo/components/plans/PlanCatalogue.tsx   inRegion, sorting
 *   ../Avealo/components/plans/PlanSelection.tsx   plan sorting and labels
 */
import { SITE_URL } from '@/config/env';
import { formatPrice, type Messages } from '@/i18n';
import type {
  CatalogueEntry,
  FaqItem,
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
  'balkans',
  'asia-pacific',
  'middle-east',
  'americas',
  'africa',
  'global',
]);

/** Balkans count as Europe; global plans show under every region. */
export const inRegion = (entry: CatalogueEntry, region: RegionFilter) =>
  region === 'all' ||
  entry.region === region ||
  (region === 'europe' && entry.region === 'balkans') ||
  entry.kind === 'global';

export const inKind = (entry: CatalogueEntry, kind: KindFilter) =>
  kind === 'all' || entry.kind === kind;

export const normalizeDestination = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Name, code, slug and a few aliases ("USA", "Turkey"). */
export function matchesDestination(entry: CatalogueEntry, query: string) {
  const alias =
    entry.slug === 'usa' ? 'USA United States America' : entry.slug === 'turkey' ? 'Turkey Turkiye' : '';
  return normalizeDestination(
    `${entry.name} ${entry.code} ${entry.slug.replace(/-/g, ' ')} ${alias}`,
  ).includes(normalizeDestination(query));
}

/**
 * Regional plans also match a list of stops ("italy, france, spain") when
 * every stop is a confirmed ("covered") country on the plan.
 */
export function matchesStops(entry: CatalogueEntry, query: string) {
  if (entry.kind === 'country' || !entry.coverage?.length) return false;
  const stops = query.split(',').map(normalizeDestination).filter(Boolean);
  return (
    stops.length > 0 &&
    stops.every((stop) =>
      entry.coverage!.some(
        (country) =>
          country.status === 'covered' &&
          (normalizeDestination(country.name).includes(stop) || country.code.toLowerCase() === stop),
      ),
    )
  );
}

export const matchesQuery = (entry: CatalogueEntry, query: string) =>
  !query.trim() || matchesDestination(entry, query) || matchesStops(entry, query);

export const hasPrices = (entries: CatalogueEntry[]) =>
  entries.some((entry) => entry.priceFrom !== null);

export function sortEntries(entries: CatalogueEntry[], sort: SortKey) {
  return [...entries].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'price') {
      const pa = a.priceFrom === null ? Infinity : Number(a.priceFrom);
      const pb = b.priceFrom === null ? Infinity : Number(b.priceFrom);
      return pa - pb || a.rank - b.rank;
    }
    return a.rank - b.rank;
  });
}

export function findEntry(entries: CatalogueEntry[], slug: string) {
  return entries.find((entry) => entry.slug === slug) ?? null;
}

export function popularEntries(entries: CatalogueEntry[]) {
  return POPULAR_SLUGS.flatMap((slug) => findEntry(entries, slug) ?? []);
}

// ─── Labels ─────────────────────────────────────────────────────────────────

export const kindLabel = (entry: CatalogueEntry, t: Messages) => t.catalogue.kindLabel[entry.kind];

export { formatPrice };

export function entrySubtitle(entry: CatalogueEntry, t: Messages) {
  const parts: string[] = [];
  if (entry.kind !== 'country' && entry.countryCount) parts.push(t.common.countries(entry.countryCount));
  if (entry.priceFrom !== null) parts.push(t.common.from(formatPrice(entry.priceFrom)));
  if (!parts.length) {
    parts.push(entry.kind === 'country' ? t.catalogue.regionTitle[entry.region] : kindLabel(entry, t));
  }
  return parts.join(' · ');
}

/** The API's own intro (English for now), else the app's text in the current language. */
export function introFor(entry: CatalogueEntry, t: Messages) {
  if (entry.intro) return entry.intro;
  if (entry.kind === 'country') return t.destination.introCountry(entry.name);
  const count = entry.countryCount ? t.common.countries(entry.countryCount) : t.destination.manyCountries;
  const phrase = t.catalogue.regionPhrase[entry.kind === 'global' ? 'worldwide' : entry.region];
  return t.destination.introRegional(count, phrase);
}

// ─── Plans ──────────────────────────────────────────────────────────────────

export const planSizeLabel = (dataGb: number | null, t: Messages) =>
  dataGb === null ? t.common.unlimited : t.catalogue.gb(dataGb);

export const daysLabel = (days: number, t: Messages) => t.common.days(days);

export function planTitle(plan: PlanOption, t: Messages) {
  return `${planSizeLabel(plan.dataGb, t)} · ${daysLabel(plan.validityDays, t)}`;
}

/** Smallest data first, Unlimited last; shorter validity first within a size. */
export const sortPlans = (plans: PlanOption[]) =>
  [...plans].sort(
    (a, b) =>
      (a.dataGb ?? Infinity) - (b.dataGb ?? Infinity) ||
      a.validityDays - b.validityDays ||
      Number(a.price) - Number(b.price),
  );

export const defaultPlan = (plans: PlanOption[]) =>
  plans.find((plan) => plan.mostPicked) ?? plans[0];

/** Live MegaEsim ids; the sample plans ("japan-5gb") can't be bought. */
export const isPurchasablePlanId = (id: string) => /^[PR]\d+$/.test(id);

/** One row under "Plan details". `null` = the supplier hasn't confirmed it yet. */
export type PlanFact = { label: string; value: string | null };

export function planFacts(entry: CatalogueEntry, option: PlanOption, t: Messages): PlanFact[] {
  const f = t.facts;
  const details = option.details;
  const place = entry.kind === 'country' ? entry.name : f.aCoveredCountry;
  const yesNo = (value: boolean | null | undefined, sample: string) =>
    details ? (value == null ? null : value ? f.allowed : f.notAllowed) : sample;

  const facts: PlanFact[] = [
    {
      label: f.whenItStarts,
      value: details?.kind === 'number' ? f.startsOnInstall : f.startsOnConnect(place),
    },
    { label: f.validity, value: f.validityValue(daysLabel(option.validityDays, t)) },
    {
      label: f.callsTexts,
      value: details?.kind === 'number' ? f.includesNumber : f.dataOnly,
    },
    { label: f.hotspot, value: yesNo(details?.hotspot, f.allowed) },
    { label: f.topUps, value: details ? null : f.topUpsValue },
  ];
  if (details) facts.push({ label: f.network, value: details.network });
  if (option.dataGb === null) {
    if (details?.fairUse) {
      facts.push({ label: f.fairUse, value: details.fairUse });
    } else {
      facts.push(
        { label: f.fullSpeedPerDay, value: null },
        { label: f.speedAfter, value: null },
        { label: f.hotspotLimit, value: null },
      );
    }
  }
  return facts;
}

/** FAQ for the detail page: live plans get the provider-safe set, as on the web. */
export function faqsFor(entry: CatalogueEntry, live: boolean, t: Messages): FaqItem[] {
  const q = t.faq;
  if (live) {
    return [
      {
        question: q.whereQ,
        answer: entry.kind === 'country' ? q.whereCountryA(entry.name) : q.whereRegionalA,
      },
      { question: q.allowanceQ, answer: q.allowanceA },
      { question: q.callsQ, answer: q.callsA },
    ];
  }
  const where = entry.kind === 'country' ? entry.name : q.everyCoveredCountry;
  return [
    ...(entry.faqs ?? [
      {
        question: q.everywhereQ(entry.kind === 'country' ? entry.name : null),
        answer: q.everywhereA,
      },
    ]),
    { question: q.appsQ, answer: q.appsA },
    { question: q.numberQ, answer: q.numberA(where) },
    { question: q.startQ, answer: q.startA(where) },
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
