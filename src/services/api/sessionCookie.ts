import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * The API authenticates with the HttpOnly `__Host-avealo.session` cookie.
 *
 * On iOS and Android we keep that cookie ourselves (in the device keychain /
 * keystore) and send it on every request, instead of relying on the native
 * cookie jar. On the web the browser owns the cookie, so nothing is stored here.
 */
export const SESSION_COOKIE_NAME = '__Host-avealo.session';

const STORAGE_KEY = 'avealo.sessionCookie';
const isNative = Platform.OS !== 'web';

// Cached in memory so each request doesn't hit secure storage.
let cached: string | null | undefined;

export async function getSessionCookie(): Promise<string | null> {
  if (!isNative) return null;
  if (cached === undefined) {
    cached = await SecureStore.getItemAsync(STORAGE_KEY).catch(() => null);
  }
  return cached;
}

/**
 * The cookie as last read or written, without touching storage. Set as soon as
 * the session is restored at app start, so it's safe to use for image headers.
 */
export function peekSessionCookie(): string | null {
  return cached ?? null;
}

export async function setSessionCookie(value: string): Promise<void> {
  if (!isNative) return;
  cached = value;
  await SecureStore.setItemAsync(STORAGE_KEY, value);
}

export async function clearSessionCookie(): Promise<void> {
  if (!isNative) return;
  cached = null;
  await SecureStore.deleteItemAsync(STORAGE_KEY).catch(() => undefined);
}

/**
 * Reads the session cookie from a response's Set-Cookie header(s).
 * Returns the new value, `null` when the server cleared it, or `undefined` when
 * the response did not touch it.
 */
export function readSessionCookie(setCookieHeader: string | null): string | null | undefined {
  if (!setCookieHeader) return undefined;

  // Several cookies may arrive joined by ", ". Split only on commas that start a
  // new `name=` pair, so dates like "Expires=Thu, 01 Jan 1970" stay intact.
  const cookie = setCookieHeader
    .split(/,(?=\s*[^;,\s]+=)/)
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!cookie) return undefined;

  const [pair, ...attributes] = cookie.split(';').map((part) => part.trim());
  const value = pair.slice(SESSION_COOKIE_NAME.length + 1);
  const expired = attributes.some((attribute) => {
    const [key, ...rest] = attribute.split('=');
    const attrValue = rest.join('=');
    if (/^max-age$/i.test(key)) return Number(attrValue) <= 0;
    if (/^expires$/i.test(key)) return Date.parse(attrValue) <= Date.now();
    return false;
  });

  return !value || expired ? null : value;
}
