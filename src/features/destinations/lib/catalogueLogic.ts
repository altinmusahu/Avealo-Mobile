/**
 * Catalogue rules shared by the home, destinations and detail screens.
 * Ported from the web app so both behave the same:
 *   ../Avealo/lib/catalogue.ts                     planFacts, faqsFor, introFor, kindLabel
 *   ../Avealo/lib/destination-presentation.ts      search, photos
 *   ../Avealo/components/plans/PlanCatalogue.tsx   inRegion, sorting
 *   ../Avealo/components/plans/PlanSelection.tsx   plan sorting and labels
 */
import { SITE_URL } from '@/config/env';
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

export const REGIONS: { id: RegionFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'europe', label: 'Europe' },
  { id: 'asia-pacific', label: 'Asia' },
  { id: 'americas', label: 'Americas' },
  { id: 'africa', label: 'Africa' },
  { id: 'middle-east', label: 'Middle East' },
  { id: 'oceania', label: 'Oceania' },
];

export const KINDS: { id: KindFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'country', label: 'Country' },
  { id: 'super', label: 'Regional' },
  { id: 'global', label: 'Global' },
];

export const SORTS: { id: SortKey; label: string }[] = [
  { id: 'popular', label: 'Most popular' },
  { id: 'price', label: 'Lowest price' },
  { id: 'name', label: 'Name A–Z' },
];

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

const REGION_LABEL: Record<RegionId, string> = {
  europe: 'Europe',
  balkans: 'the Balkans',
  'asia-pacific': 'Asia',
  americas: 'the Americas',
  africa: 'Africa',
  'middle-east': 'the Middle East',
  oceania: 'Oceania',
  worldwide: 'Worldwide',
};

export const regionLabel = (id: RegionId) => REGION_LABEL[id];

export function kindLabel(entry: CatalogueEntry) {
  return entry.kind === 'country' ? 'Country' : entry.kind === 'super' ? 'Regional plan' : 'Global';
}

/** Prices come from MegaEsim's retail price list, in US dollars. */
export const formatPrice = (price: string) => `$${price}`;

export function entrySubtitle(entry: CatalogueEntry) {
  const parts: string[] = [];
  if (entry.kind !== 'country' && entry.countryCount) parts.push(`${entry.countryCount} countries`);
  if (entry.priceFrom !== null) parts.push(`from ${formatPrice(entry.priceFrom)}`);
  if (!parts.length) parts.push(entry.kind === 'country' ? regionTitle(entry.region) : kindLabel(entry));
  return parts.join(' · ');
}

const regionTitle = (id: RegionId) => REGION_LABEL[id].replace(/^the /, '').replace(/^./, (c) => c.toUpperCase());

export function introFor(entry: CatalogueEntry) {
  if (entry.intro) return entry.intro;
  if (entry.kind === 'country') {
    return `Land online anywhere in ${entry.name}. Install at home, switch on when you touch down, and keep your number for calls and texts.`;
  }
  const count = entry.countryCount ? `${entry.countryCount} countries` : 'many countries';
  return `One eSIM for ${count}${entry.kind === 'global' ? ' worldwide' : ` across ${regionLabel(entry.region)}`}. Cross borders without swapping plans.`;
}

// ─── Plans ──────────────────────────────────────────────────────────────────

export const planSizeLabel = (dataGb: number | null) => (dataGb === null ? 'Unlimited' : `${dataGb} GB`);
export const daysLabel = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`;

export function planTitle(plan: PlanOption) {
  return `${planSizeLabel(plan.dataGb)} · ${daysLabel(plan.validityDays)}`;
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

export function planFacts(entry: CatalogueEntry, option: PlanOption): PlanFact[] {
  const details = option.details;
  const place = entry.kind === 'country' ? entry.name : 'a covered country';
  const yesNo = (value: boolean | null | undefined, sample: string) =>
    details ? (value == null ? null : value ? 'Allowed' : 'Not allowed') : sample;
  const facts: PlanFact[] = [
    {
      label: 'When it starts',
      value:
        details?.kind === 'number'
          ? 'When you install the eSIM'
          : `When it first connects to a network in ${place}, not when you buy or install it`,
    },
    { label: 'Validity', value: `${daysLabel(option.validityDays)} from activation` },
    {
      label: 'Calls & texts',
      value: details?.kind === 'number' ? 'Includes a phone number' : 'Data only. Your home SIM keeps your number',
    },
    { label: 'Hotspot sharing', value: yesNo(details?.hotspot, 'Allowed') },
    { label: 'Top-ups', value: details ? null : 'Add data to the same eSIM' },
  ];
  if (details) facts.push({ label: 'Network', value: details.network });
  if (option.dataGb === null) {
    if (details?.fairUse) {
      facts.push({ label: 'Fair use', value: details.fairUse });
    } else {
      facts.push(
        { label: 'Full-speed data per day', value: null },
        { label: 'Speed after that', value: null },
        { label: 'Hotspot limit', value: null },
      );
    }
  }
  return facts;
}

/** FAQ for the detail page: live plans get the provider-safe set, as on the web. */
export function faqsFor(entry: CatalogueEntry, live: boolean): FaqItem[] {
  if (live) {
    return [
      {
        question: 'Where can I use this plan?',
        answer:
          entry.kind === 'country'
            ? `This plan is for ${entry.name}. Check the selected plan’s network details before you buy.`
            : 'Check the country list under Coverage for every stop on your route. Local signal depends on the partner network.',
      },
      {
        question: 'Which data allowance and validity do I get?',
        answer: 'Choose an option in the plan list. Your plan summary shows the allowance, duration and price for that option.',
      },
      {
        question: 'Does my plan include calls or hotspot?',
        answer: 'Check Plan details for the selected option to see calls, texts and hotspot support.',
      },
    ];
  }
  const where = entry.kind === 'country' ? entry.name : 'every covered country';
  return [
    ...(entry.faqs ?? [
      {
        question: `Does it work everywhere in ${entry.kind === 'country' ? entry.name : 'the region'}?`,
        answer:
          'It works wherever our partner networks have coverage, which includes all major cities and most travel routes. Coverage in remote areas can vary.',
      },
    ]),
    {
      question: 'Can I use WhatsApp, maps and ride apps?',
      answer: 'Yes. Your plan is regular mobile data, so every app that works online works with Avealo.',
    },
    {
      question: 'Do I get a local phone number?',
      answer: `No, plans are data only. Your home SIM stays on for calls and texts, and you can call over WhatsApp or FaceTime using your data in ${where}.`,
    },
    {
      question: 'When does my plan start?',
      answer: `When your eSIM first connects to a network in ${where}, not when you buy or install it. So you can install days before your trip.`,
    },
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
