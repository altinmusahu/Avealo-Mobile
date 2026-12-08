import { useEffect, useState } from 'react';
import { ApiError } from '@/services/api/apiClient';
import { useI18n } from '@/i18n';
import { authService } from '@/services/auth/authService';
import { useSession } from '@/state/session';
import { toFormErrors } from './formErrors';

export const CODE_LENGTH = 6;
const DEFAULT_RESEND_COOLDOWN_SECONDS = 60;

export function useVerifyEmailViewModel() {
  const { user, updateUser, signOut } = useSession();
  const { t } = useI18n();
  const [code, setCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const resendInSeconds = Math.max(0, Math.ceil((resendAvailableAt - now) / 1000));

  // Tick once a second while the resend button is cooling down.
  useEffect(() => {
    if (resendAvailableAt <= Date.now()) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [resendAvailableAt]);

  async function verify(value = code) {
    if (isVerifying || value.length !== CODE_LENGTH) return;

    setIsVerifying(true);
    setError(undefined);
    setNotice(undefined);
    try {
      const verifiedUser = await authService.verifyEmail(value);
      // emailVerified is now true, so the root layout opens home.
      updateUser(verifiedUser);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // "Invalid or expired code" from the server, in the app's language.
        setError(t.auth.verify.invalidCode);
      } else {
        const { form, fields } = toFormErrors(err, ['code'] as const);
        setError(fields.code ?? form);
      }
      setCode('');
      setIsVerifying(false);
    }
  }

  async function resend() {
    if (isResending || resendInSeconds > 0) return;

    setIsResending(true);
    setError(undefined);
    setNotice(undefined);
    try {
      const result = await authService.resendVerificationEmail();
      const availableAt = result.resendAvailableAt
        ? Date.parse(result.resendAvailableAt)
        : Date.now() + DEFAULT_RESEND_COOLDOWN_SECONDS * 1000;
      setNow(Date.now());
      setResendAvailableAt(availableAt);
      setNotice(t.auth.verify.newCodeSent(result.email));
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        const seconds = err.retryAfterSeconds ?? DEFAULT_RESEND_COOLDOWN_SECONDS;
        setNow(Date.now());
        setResendAvailableAt(Date.now() + seconds * 1000);
      }
      setError(toFormErrors(err, []).form);
    } finally {
      setIsResending(false);
    }
  }

  return {
    email: user?.email ?? '',
    code,
    isVerifying,
    isResending,
    resendInSeconds,
    error,
    notice,
    setCode: (value: string) => {
      const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH);
      setCode(digits);
      setError(undefined);
      // Submit as soon as the last digit is typed or pasted.
      if (digits.length === CODE_LENGTH) verify(digits);
    },
    verify: () => verify(),
    resend,
    useAnotherEmail: signOut,
  };
}
