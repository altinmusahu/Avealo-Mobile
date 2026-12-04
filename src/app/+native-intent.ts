/**
 * Rewrites incoming deep links before Expo Router handles them.
 *
 * Stripe returns to avealo://checkout/return?session_id=… (via the backend's
 * redirect page). While the app is open, the checkout screen is waiting for
 * exactly that URL in WebBrowser.openAuthSessionAsync and navigates on its own,
 * so the router must not open the screen a second time. On a cold start
 * (the app was killed during payment) the link is routed normally and the
 * status screen confirms the order from the session_id.
 *
 * Google sign-in returns to avealo://auth/google?code=…, which the login screen
 * is likewise waiting for. It is not a screen: on a cold start the code is
 * useless (its PKCE verifier was only in memory), so go to login instead.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (path.includes('auth/google')) return initial ? '/login' : null;
  if (!initial && path.includes('checkout/return')) return null;
  return path;
}
