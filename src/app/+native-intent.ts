/**
 * Rewrites incoming deep links before Expo Router handles them.
 *
 * Google sign-in returns to avealo://auth/google?code=…. While the app is open,
 * the login screen is waiting for exactly that URL and carries on by itself. It
 * is not a screen: on a cold start the code is useless (its PKCE verifier was
 * only in memory), so go to login instead.
 */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (path.includes('auth/google')) return initial ? '/login' : null;
  return path;
}
