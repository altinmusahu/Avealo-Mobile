import { SITE_URL } from '@/config/env';
import { LOCALES } from '@/i18n/locales';

/**
 * What a URL the payment page navigates to means for the app.
 *
 * After paying, Paysera sends the customer back to the site
 * (../Avealo server/modules/orders/checkout.service.ts and top-up.service.ts):
 *   success           → {site}/checkout/success/?order={id}&key={proof}
 *   cancelled plan    → {site}/checkout/?plan=…&from=…&cancelled=1
 *   cancelled top-up  → {site}/account/esims/{id}/?cancelled=1
 * The payment sheet catches those instead of loading the website's pages.
 */
export type PaymentNavigation =
  | { kind: 'paid'; orderId: string; url: string }
  | { kind: 'cancelled' }
  /** A bank or wallet app link (not http/https): hand it to the OS. */
  | { kind: 'external' }
  /** Part of paying (Paysera, 3-D Secure, the bank): let the sheet load it. */
  | { kind: 'continue' };

/** Paths come with or without a language prefix ("/de/checkout/…"). */
const LOCALE_PREFIX = `(?:/(?:${LOCALES.join('|')}))?`;
const SUCCESS_PATH = new RegExp(`^${LOCALE_PREFIX}/checkout/success/?$`);
const CANCELLED_PATH = new RegExp(`^${LOCALE_PREFIX}/(?:checkout|account/esims/[^/]+)/?$`);

function safeUrl(value: string) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function classifyPaymentUrl(value: string): PaymentNavigation {
  const url = safeUrl(value);
  if (!url) return { kind: 'continue' };
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    // about:blank and friends belong to the page itself.
    return url.protocol === 'about:' || url.protocol === 'data:' || url.protocol === 'blob:'
      ? { kind: 'continue' }
      : { kind: 'external' };
  }
  // Only our own site's return pages count, over https: the success link is opened with the session.
  // A look-alike path elsewhere is just a page.
  if (`${url.protocol}//${url.host}` !== SITE_URL) return { kind: 'continue' };

  if (SUCCESS_PATH.test(url.pathname)) {
    const orderId = url.searchParams.get('order');
    if (orderId) return { kind: 'paid', orderId, url: url.toString() };
  }
  if (CANCELLED_PATH.test(url.pathname) && url.searchParams.get('cancelled') === '1') {
    return { kind: 'cancelled' };
  }
  return { kind: 'continue' };
}
