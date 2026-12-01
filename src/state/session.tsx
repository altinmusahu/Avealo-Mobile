import type { Href } from 'expo-router';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { ApiError, setUnauthorizedHandler } from '@/services/api/apiClient';
import { getSessionCookie } from '@/services/api/sessionCookie';
import { authService } from '@/services/auth/authService';
import type { Session, User } from '@/services/auth/authTypes';

/**
 * loading   → restoring the saved session at app start (splash screen is shown)
 * signedOut → welcome / login / sign-up
 * signedIn  → a session exists; check `user.emailVerified` for the verify step
 */
export type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionContextValue = {
  status: SessionStatus;
  user: User | null;
  /** Store the session returned by login / sign-up. */
  startSession: (session: Session) => void;
  /** Replace the user, e.g. after verifying the email or editing the profile. */
  updateUser: (user: User) => void;
  /** Reload the user from the API. */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * Where to go after the next sign-in, e.g. the plan being bought when the
   * session expired at checkout. The root layout sends the user to login, then here.
   */
  returnTo: Href | null;
  setReturnTo: (href: Href | null) => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [returnTo, setReturnTo] = useState<Href | null>(null);

  function clear() {
    setUser(null);
    setStatus('signedOut');
  }

  async function refresh() {
    try {
      const session = await authService.getSession();
      setUser(session.user);
      setStatus('signedIn');
    } catch (error) {
      // 401 → no valid session. Anything else (offline, 5xx) also lands on the
      // welcome screen for now; the saved cookie is kept so a retry can succeed.
      if (!(error instanceof ApiError) || error.status !== 401) {
        console.warn('Could not restore the session', error);
      }
      clear();
    }
  }

  useEffect(() => {
    setUnauthorizedHandler(clear);

    // Skip the request when nothing was saved (native). On the web the browser
    // holds the cookie, so always ask.
    getSessionCookie().then(async (cookie) => {
      if (cookie || process.env.EXPO_OS === 'web') await refresh();
      else clear();
    });

    return () => setUnauthorizedHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: SessionContextValue = {
    status,
    user,
    startSession: (session) => {
      setUser(session.user);
      setStatus('signedIn');
    },
    updateUser: setUser,
    refresh,
    signOut: async () => {
      try {
        await authService.logout();
      } catch (error) {
        console.warn('Logout request failed; signing out locally', error);
      }
      setReturnTo(null);
      clear();
    },
    returnTo,
    setReturnTo,
  };

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const ctx = use(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}
