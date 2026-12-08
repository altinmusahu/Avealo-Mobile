import { getLocale } from '@/i18n';
import { apiRequest } from '../api/apiClient';
import type {
  CheckoutOrder,
  ConfirmOrderRequest,
  StartCheckoutRequest,
  StartCheckoutResponse,
} from './checkoutTypes';

/** Calls to the checkout endpoints. Both need a signed-in session. */
export const checkoutService = {
  /**
   * POST /checkout/ — creates a pending order and returns Paysera's payment page.
   * The site picks the page's language from its avealo_locale cookie.
   * Errors: UNAUTHORIZED (401), VALIDATION_ERROR (400, e.g. acceptTerms),
   * NOT_FOUND (404, plan no longer sold), TOO_MANY_REQUESTS (429),
   * CHECKOUT_UNAVAILABLE (502/503), PAYMENT_GATEWAY_ERROR (502/503).
   */
  startCheckout(body: StartCheckoutRequest) {
    return apiRequest<StartCheckoutResponse>('/checkout/', {
      method: 'POST',
      body,
      cookies: { avealo_locale: getLocale() },
    });
  },

  /**
   * POST /checkout/confirm/ (requested from the backend) — asks Stripe whether
   * the order was paid, advances fulfilment and returns the order with its eSIM.
   * Safe to call repeatedly; the app polls it while the eSIM is allocated.
   * Until it exists this throws an ApiError whose `isMissingEndpoint` is true.
   */
  confirmOrder(body: ConfirmOrderRequest) {
    return apiRequest<CheckoutOrder>('/checkout/confirm/', { method: 'POST', body });
  },
};

/** "Payment-free test mode": the URL is the web success page, nothing to pay. */
export function testModeOrderId(url: string): string | null {
  const match = url.match(/\/checkout\/success\/?\?(?:.*&)?order=([a-z0-9]+)/i);
  return match ? match[1] : null;
}
