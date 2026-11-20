import { createContext, use, useState, type ReactNode } from 'react';

/**
 * signedOut  → welcome / phone / code screens
 * onboarding → the 4 onboarding steps (new clients only)
 * active     → the main app (tabs)
 */
export type SessionStatus = 'signedOut' | 'onboarding' | 'active';
export type SignInIntent = 'signup' | 'login';
export type CodeChannel = 'sms' | 'call';

type PendingSignIn = {
  intent: SignInIntent;
  /** E.164, e.g. +41791234567 */
  phone: string;
  /** Human-readable, e.g. +41 79 123 45 67 */
  displayPhone: string;
  channel: CodeChannel;
};

type SessionContextValue = {
  status: SessionStatus;
  pending: PendingSignIn | null;
  setIntent: (intent: SignInIntent) => void;
  intent: SignInIntent;
  requestCode: (input: Omit<PendingSignIn, 'intent'>) => Promise<void>;
  verifyCode: (code: string) => Promise<boolean>;
  completeOnboarding: () => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Mock session. The backend will replace `requestCode` / `verifyCode` with real
 * API calls and persist the token (e.g. expo-secure-store). Until then the
 * session lives in memory and starts signed out after a full app restart.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('signedOut');
  const [intent, setIntent] = useState<SignInIntent>('signup');
  const [pending, setPending] = useState<PendingSignIn | null>(null);

  const requestCode: SessionContextValue['requestCode'] = async (input) => {
    await wait(500);
    setPending({ ...input, intent });
  };

  const verifyCode = async (code: string) => {
    await wait(700);
    if (code === '000000') return false;
    setStatus(pending?.intent === 'login' ? 'active' : 'onboarding');
    return true;
  };

  const value: SessionContextValue = {
    status,
    pending,
    intent,
    setIntent,
    requestCode,
    verifyCode,
    completeOnboarding: () => setStatus('active'),
    signOut: () => {
      setPending(null);
      setStatus('signedOut');
    },
  };

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const ctx = use(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}
