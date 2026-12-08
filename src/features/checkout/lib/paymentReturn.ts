import { SITE_URL } from '@/config/env';
import { LOCALES } from '@/i18n';

/**
 * What a URL the payment page navigates to means for the app.
 *
 * After paying, Paysera sends the customer back to the site
 * (../Avealo server/modules/orders/checkout.service.ts):
 *   success → {site}/checkout/success/?order={id}&key={proof}
 *   failure → {site}/checkout/?plan=…&from=…&cancelled=1
 * The payment sheet catches those instead of loading the website's pages.
 */
export type PaymentNavigation =
  | { kind: 'paid'; orderId: string; url: string }
  | { kind: 'cancelled' }
  /** A bank or wallet app link (not http/https): hand it to the OS. */
  | { kind: 'external' }
  /** Part of paying (Paysera, 3-D Secure, the bank): let the sheet load it. */
  | { kind: 'continue' };

const SITE_HOST = safeUrl(SITE_URL)?.host ?? '';
/** "/checkout/…" with or without a language prefix ("/de/checkout/…"). */
const LOCALE_PREFIX = `(?:/(?:${LOCALES.join('|')}))?`;
const SUCCESS_PATH = new RegExp(`^${LOCALE_PREFIX}/checkout/success/?$`);
const CHECKOUT_PATH = new RegExp(`^${LOCALE_PREFIX}/checkout/?$`);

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
  // Only our own site's return pages count; a look-alike path elsewhere is just a page.
  if (url.host !== SITE_HOST) return { kind: 'continue' };

  if (SUCCESS_PATH.test(url.pathname)) {
    const orderId = url.searchParams.get('order');
    if (orderId) return { kind: 'paid', orderId, url: url.toString() };
  }
  if (CHECKOUT_PATH.test(url.pathname) && url.searchParams.get('cancelled') === '1') {
    return { kind: 'cancelled' };
  }
  return { kind: 'continue' };
}
