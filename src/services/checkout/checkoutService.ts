import { getLocale } from '@/i18n';
import { apiRequest, sessionHeaders } from '../api/apiClient';
import type { StartCheckoutRequest, StartPaymentResponse, StartTopUpRequest } from './checkoutTypes';

/** The site picks the payment page's language from this cookie. */
const languageCookie = () => ({ avealo_locale: getLocale() });

/** Calls that start and confirm a payment. All need a signed-in session. */
export const checkoutService = {
  /**
   * POST /checkout/ — creates a pending order and returns where to pay.
   * Errors: UNAUTHORIZED (401), VALIDATION_ERROR (400), NOT_FOUND (404, plan no longer sold),
   * CONFLICT (409, the price has changed), TOO_MANY_REQUESTS (429), CHECKOUT_UNAVAILABLE (502/503).
   */
  startCheckout(body: StartCheckoutRequest) {
    return apiRequest<StartPaymentResponse>('/checkout/', { method: 'POST', body, cookies: languageCookie() });
  },

  /**
   * POST /users/me/esims/{id}/top-ups/ — the same, for more data on an eSIM the customer has.
   * Errors: as above, plus FORBIDDEN (403, email not verified) and TOP_UP_UNAVAILABLE (503).
   */
  startTopUp(esimId: string, body: StartTopUpRequest) {
    return apiRequest<StartPaymentResponse>(`/users/me/esims/${encodeURIComponent(esimId)}/top-ups/`, {
      method: 'POST',
      body,
      cookies: languageCookie(),
    });
  },

  /**
   * Opens the site's own success page (`successUrl`, from the payment page's redirect) in the
   * background. That makes the server ask Paysera about the order straight away, without waiting
   * for Paysera's webhook. The answer isn't used: only the order itself says whether it's paid.
   */
  async confirmPayment(successUrl: string) {
    try {
      // English is the site's unprefixed language, so this isn't redirected to another address.
      await fetch(successUrl, { headers: { ...sessionHeaders(), 'Accept-Language': 'en' }, credentials: 'omit' });
    } catch {
      // The webhook confirms it instead.
    }
  },
};
