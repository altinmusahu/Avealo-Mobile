/**
 * Rewrites incoming deep links before Expo Router handles them.
 *
 * Stripe returns to avealo://checkout/return?session_id=… (via the backend's
 * redirect page). While the app is open, the checkout screen is waiting for
 * exactly that URL in WebBrowser.openAuthSessionAsync and navigates on its own,
 * so the router must not open the screen a second time. On a cold start
 * (the app was killed during payment) the link is routed normally and the
 * status screen confirms the order from the session_id.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (!initial && path.includes('checkout/return')) return null;
  return path;
}
