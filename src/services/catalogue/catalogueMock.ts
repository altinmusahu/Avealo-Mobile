/**
 * ⚠️ MOCK DATA — used only while GET /catalogue/ and GET /catalogue/{slug}/plans/
 * don't exist on the backend yet. catalogueService switches to live data by
 * itself as soon as those endpoints answer.
 *
 * Copied from the web app's sample catalogue (../Avealo/lib/catalogue.ts →
 * CATALOGUE and planOptions()). Prices are the design's sample prices, and the
 * plan ids ("japan-5gb") are not MegaEsim ids, so these plans cannot be bought.
 */
import type { CatalogueEntry, CoverageCountry, PlanOption, RegionId } from './catalogueTypes';

const pending = (name: string, code: string): CoverageCountry => ({ name, code, status: 'pending' });

const country = (
  slug: string,
  name: string,
  code: string,
  region: RegionId,
  rank: number,
  priceFrom = '4.90',
): CatalogueEntry => ({ slug, name, code, region, kind: 'country', rank, priceFrom });

const multi = (
  slug: string,
  name: string,
  code: string,
  region: RegionId,
  kind: 'super' | 'global',
  rank: number,
  priceFrom: string,
  countryCount: string,
  tagline: string,
): CatalogueEntry => ({ slug, name, code, region, kind, rank, priceFrom, countryCount, tagline });

export const MOCK_CATALOGUE: CatalogueEntry[] = [
  {
    ...country('switzerland', 'Switzerland', 'CH', 'europe', 1),
    intro:
      'From Zürich’s trams to the Alps, stay online. Install at home, switch on when you land in Zürich or Geneva.',
  },
  country('kosovo', 'Kosovo', 'XK', 'balkans', 9, '3.90'),
  country('albania', 'Albania', 'AL', 'balkans', 10, '3.90'),
  country('north-macedonia', 'North Macedonia', 'MK', 'balkans', 20, '3.90'),
  country('serbia', 'Serbia', 'RS', 'balkans', 19, '3.90'),
  country('montenegro', 'Montenegro', 'ME', 'balkans', 21, '3.90'),
  country('germany', 'Germany', 'DE', 'europe', 5),
  country('italy', 'Italy', 'IT', 'europe', 2),
  country('france', 'France', 'FR', 'europe', 4),
  country('spain', 'Spain', 'ES', 'europe', 6),
  country('portugal', 'Portugal', 'PT', 'europe', 14),
  country('austria', 'Austria', 'AT', 'europe', 16),
  country('united-kingdom', 'United Kingdom', 'GB', 'europe', 11),
  country('turkey', 'Türkiye', 'TR', 'middle-east', 3, '5.90'),
  country('united-arab-emirates', 'United Arab Emirates', 'AE', 'middle-east', 12, '6.90'),
  country('usa', 'United States', 'US', 'americas', 7),
  country('canada', 'Canada', 'CA', 'americas', 24, '5.90'),
  country('mexico', 'Mexico', 'MX', 'americas', 25, '5.90'),
  {
    ...country('japan', 'Japan', 'JP', 'asia-pacific', 8),
    intro:
      'From Tokyo’s subway to Kyoto’s temples, land online. Install at home, switch on when you touch down at Haneda or Narita.',
  },
  country('south-korea', 'South Korea', 'KR', 'asia-pacific', 26, '5.90'),
  country('thailand', 'Thailand', 'TH', 'asia-pacific', 13),
  country('greece', 'Greece', 'GR', 'europe', 15),
  country('croatia', 'Croatia', 'HR', 'balkans', 17),
  country('netherlands', 'Netherlands', 'NL', 'europe', 18),
  country('egypt', 'Egypt', 'EG', 'africa', 22, '5.90'),
  country('morocco', 'Morocco', 'MA', 'africa', 23, '5.90'),
  country('singapore', 'Singapore', 'SG', 'asia-pacific', 27),
  country('indonesia', 'Indonesia', 'ID', 'asia-pacific', 28),
  country('vietnam', 'Vietnam', 'VN', 'asia-pacific', 29),
  country('india', 'India', 'IN', 'asia-pacific', 30, '5.90'),
  country('malaysia', 'Malaysia', 'MY', 'asia-pacific', 31),
  country('saudi-arabia', 'Saudi Arabia', 'SA', 'middle-east', 32, '6.90'),
  country('qatar', 'Qatar', 'QA', 'middle-east', 33, '6.90'),
  country('jordan', 'Jordan', 'JO', 'middle-east', 34, '6.90'),
  country('brazil', 'Brazil', 'BR', 'americas', 35, '6.90'),
  country('argentina', 'Argentina', 'AR', 'americas', 36, '6.90'),
  country('colombia', 'Colombia', 'CO', 'americas', 37, '6.90'),
  country('peru', 'Peru', 'PE', 'americas', 38, '6.90'),
  country('south-africa', 'South Africa', 'ZA', 'africa', 39, '6.90'),
  country('kenya', 'Kenya', 'KE', 'africa', 40, '6.90'),
  country('tanzania', 'Tanzania', 'TZ', 'africa', 41, '6.90'),
  country('tunisia', 'Tunisia', 'TN', 'africa', 42, '5.90'),
  country('australia', 'Australia', 'AU', 'oceania', 43, '5.90'),
  country('new-zealand', 'New Zealand', 'NZ', 'oceania', 44, '5.90'),
  multi('europe-plus', 'Europe', 'EU', 'europe', 'super', 0.5, '9.90', '39', 'Most popular'),
  {
    ...multi('balkans', 'Balkans', 'BK', 'balkans', 'super', 50, '7.90', '8', 'Road trip'),
    coverage: [
      pending('Albania', 'AL'),
      pending('Bosnia and Herzegovina', 'BA'),
      pending('Croatia', 'HR'),
      pending('Kosovo', 'XK'),
      pending('Montenegro', 'ME'),
      pending('North Macedonia', 'MK'),
      pending('Serbia', 'RS'),
      pending('Slovenia', 'SI'),
    ],
  },
  multi('asia-pacific', 'Asia', 'AP', 'asia-pacific', 'super', 51, '9.90', '14', 'Backpacker'),
  multi('middle-east', 'Middle East', 'MDE', 'middle-east', 'super', 52, '11.90', '9', 'Business'),
  multi('americas', 'Americas', 'AM', 'americas', 'super', 53, '12.90', '6', 'North & South'),
  multi('africa', 'Africa', 'AF', 'africa', 'super', 54, '14.90', '12', 'Safari'),
  multi('global', 'Global', 'GL', 'worldwide', 'global', 55, '19.90', '120+', 'Worldwide'),
];

/** Sample plans, as the web's planOptions(). */
export function mockPlans(entry: CatalogueEntry): PlanOption[] {
  if (entry.priceFrom === null) return [];
  const priceFrom = Number(entry.priceFrom);
  const countrySizes: [number | null, number, number][] = [
    [1, 7, 0],
    [3, 15, 3],
    [10, 30, 8],
    [20, 30, 15],
    [null, 7, 25],
  ];
  const regionalSizes: [number | null, number, number][] = [
    [3, 15, 0],
    [5, 30, 3],
    [10, 30, 8],
    [20, 30, 15],
  ];
  return (entry.kind === 'country' ? countrySizes : regionalSizes).map(
    ([dataGb, validityDays, extra]) => ({
      id: `${entry.slug}-${dataGb === null ? 'unlimited' : `${dataGb}gb`}`,
      dataGb,
      validityDays,
      price: (priceFrom + extra).toFixed(2),
      mostPicked: dataGb === 10,
    }),
  );
}
