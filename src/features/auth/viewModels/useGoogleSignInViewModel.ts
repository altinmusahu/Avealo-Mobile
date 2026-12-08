import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Platform } from 'react-native';
import { getLocale, getMessages } from '@/i18n';
import { accountService } from '@/services/account/accountService';
import { ApiError } from '@/services/api/apiClient';
import { authService } from '@/services/auth/authService';
import { createPkcePair } from '@/services/auth/pkce';
import { useSession } from '@/state/session';
import { toFormErrors } from './formErrors';

/**
 * Where the backend sends the browser back to after Google:
 * avealo://auth/google, or exp://…/--/auth/google in Expo Go.
 * src/app/+native-intent.ts keeps the router from opening it as a screen.
 */
const returnUrl = () => Linking.createURL('auth/google');

/** Same wording as the website (server/modules/auth/google.ts → googleSignInNotice). */
function noticeFor(status: string | undefined) {
  const t = getMessages().auth.google;
  switch (status) {
    case 'existing':
      return t.existing;
    case 'cancelled':
      return undefined; // The user backed out on Google's page: nothing to explain.
    default:
      return t.failed;
  }
}

function errorMessage(error: unknown) {
  const t = getMessages();
  if (!(error instanceof ApiError)) return toFormErrors(error, []).form;
  // An older or misconfigured server: fail gracefully.
  if (error.isMissingEndpoint || error.status === 503) return t.auth.google.unavailable;
  // 401: the one-time code was unknown, used, expired or didn't match; a new attempt starts over.
  // 400: the server rejected returnUrl or codeChallenge (logged in development by signIn).
  if (error.status === 401 || error.status === 400) return t.auth.google.failed;
  if (error.status === 429) {
    const seconds = error.retryAfterSeconds;
    if (!seconds) return t.auth.google.tooMany;
    const wait = seconds < 120 ? t.common.waitSeconds(seconds) : t.common.waitMinutes(Math.ceil(seconds / 60));
    return t.auth.google.tooManyIn(wait);
  }
  return toFormErrors(error, []).form;
}

/** Created by this sign-in: Google sign-up gives new accounts the server's default language. */
const isNewAccount = (createdAt: string) => Date.now() - Date.parse(createdAt) < 5 * 60 * 1000;

const firstParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * "Continue with Google": the website's Google sign-in runs in an in-app browser
 * session; the backend returns a one-time code to the app instead of setting a
 * browser cookie, and the app exchanges it (with its PKCE verifier) for a session.
 */
export function useGoogleSignInViewModel() {
  const { startSession } = useSession();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string>();

  async function signIn() {
    if (isSigningIn) return;
    setError(undefined);

    // The web build talks to the API through its own origin, so the website's
    // Google cookie can't reach it.
    if (Platform.OS === 'web') {
      setError(getMessages().auth.google.webOnly);
      return;
    }

    setIsSigningIn(true);
    const redirect = returnUrl();
    try {
      const { verifier, challenge } = await createPkcePair();
      const { url } = await authService.startGoogle({ returnUrl: redirect, codeChallenge: challenge });

      const result = await WebBrowser.openAuthSessionAsync(url, redirect);
      // Closed the browser before finishing: back to the form, no message.
      if (result.type !== 'success') {
        setIsSigningIn(false);
        return;
      }

      const { queryParams } = Linking.parse(result.url);
      const code = firstParam(queryParams?.code);
      if (!code) {
        setError(noticeFor(firstParam(queryParams?.error)));
        setIsSigningIn(false);
        return;
      }

      const session = await authService.exchangeGoogleCode({ code, codeVerifier: verifier });
      // A brand-new account keeps the language it was created in. Best effort.
      let { user } = session;
      if (isNewAccount(user.createdAt) && user.locale !== getLocale()) {
        user = await accountService.updateProfile({ locale: getLocale() }).catch(() => user);
      }
      // The root layout navigates to home from here, as after a password login.
      startSession({ ...session, user });
    } catch (err) {
      if (__DEV__ && err instanceof ApiError && err.code === 'VALIDATION_ERROR') {
        console.warn('Google sign-in rejected', { returnUrl: redirect, fieldErrors: err.fieldErrors });
      }
      setError(errorMessage(err));
      setIsSigningIn(false);
    }
  }

  return { isSigningIn, error, signIn };
}
