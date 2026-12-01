import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { SITE_URL } from '@/config/env';

/**
 * Country outlines for the destination hero, fetched from the site
 * (../Avealo/public/images/maps/{code}.svg, generated from Natural Earth).
 * Every file is a single `<path d>` in a 200×200 viewBox; only `d` is kept.
 *
 * Cached in memory, and on native also on disk, so each map downloads once
 * per device (~2–10 KB gzipped, Russia ~54 KB raw).
 */

/** Strict: exactly one path with only path-command characters, in the 200×200 box. */
const SVG_PATTERN =
  /^\s*<svg\b[^>]*\bviewBox="0 0 200 200"[^>]*>\s*<path d="([MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+)"\s*\/>\s*<\/svg>\s*$/;

/** Lowercase ISO alpha-2, plus "xk" for Kosovo. */
const CODE_PATTERN = /^[a-z]{2}$/;

/** Bump to drop disk caches if the site's maps are ever regenerated. */
const CACHE_VERSION = 1;

/** `null` = this country has no map (404 or unexpected file). */
const memory = new Map<string, string | null>();
const inFlight = new Map<string, Promise<string | null>>();

const isNative = Platform.OS !== 'web';

/**
 * The site serves these without CORS headers, so the web build reads them
 * through its own origin (src/app/maps/[code]+api.ts). Native fetches directly.
 */
const mapUrl = (code: string) => (isNative ? `${SITE_URL}/images/maps/${code}.svg` : `/maps/${code}`);

function diskFile(code: string): File | null {
  if (!isNative) return null;
  try {
    const dir = new Directory(Paths.cache, `country-maps-v${CACHE_VERSION}`);
    if (!dir.exists) dir.create({ intermediates: true });
    return new File(dir, `${code}.txt`);
  } catch {
    return null;
  }
}

export function parseMapPath(svg: string): string | null {
  return svg.match(SVG_PATTERN)?.[1] ?? null;
}

async function load(code: string): Promise<string | null> {
  const file = diskFile(code);
  try {
    if (file?.exists) {
      const cached = await file.text();
      if (cached) return cached;
    }
  } catch {
    // Unreadable cache: fall through to the network.
  }

  const response = await fetch(mapUrl(code));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Map ${code}: HTTP ${response.status}`);

  const d = parseMapPath(await response.text());
  if (d && file) {
    try {
      if (!file.exists) file.create();
      file.write(d);
    } catch {
      // Caching is best-effort.
    }
  }
  return d;
}

export const countryMapService = {
  /** The cached path, without waiting: a string, `null` (no map), or `undefined` (not loaded yet). */
  peek(code: string): string | null | undefined {
    return memory.get(code.toLowerCase());
  },

  /**
   * The outline's `d` for a country code, or `null` when there's no map.
   * Network failures reject (and aren't cached), so the next visit retries.
   */
  getPath(rawCode: string): Promise<string | null> {
    const code = rawCode.toLowerCase();
    if (!CODE_PATTERN.test(code)) return Promise.resolve(null);
    if (memory.has(code)) return Promise.resolve(memory.get(code) ?? null);

    let pending = inFlight.get(code);
    if (!pending) {
      pending = load(code)
        .then((d) => {
          memory.set(code, d);
          return d;
        })
        .finally(() => inFlight.delete(code));
      inFlight.set(code, pending);
    }
    return pending;
  },
};
