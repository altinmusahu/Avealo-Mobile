import type { Href } from 'expo-router';
import { ApiError } from '@/services/api/apiClient';
import { useSession } from '@/state/session';

/** Why an orders request was refused, when it's about the account rather than the order. */
export type OrderAccessProblem =
  /** 401: the session expired. The API client has already signed the user out. */
  | 'signedOut'
  /** 403 FORBIDDEN: the server says the email isn't verified. */
  | 'unverified';

export function orderAccessProblem(error: unknown): OrderAccessProblem | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 401) return 'signedOut';
  if (error.status === 403) return 'unverified';
  return null;
}

/**
 * 401 / 403 handling shared by the orders screens. `here` is where to come back
 * to: after signing in again, or after verifying the email.
 */
export function useOrderAccess(here: Href) {
  const { user, updateUser, setReturnTo } = useSession();

  return {
    /** Returns the problem, if any, after acting on it (401 → login, then back here). */
    handle(error: unknown): OrderAccessProblem | null {
      const problem = orderAccessProblem(error);
      if (problem === 'signedOut') setReturnTo(here);
      return problem;
    },
    /**
     * The server says the email isn't verified though this session thought it
     * was. Believe the server: the root layout then shows the verify-email
     * screen, and brings the user back here once it's done.
     */
    verifyEmail() {
      if (!user) return;
      setReturnTo(here);
      updateUser({ ...user, emailVerified: false });
    },
  };
}
