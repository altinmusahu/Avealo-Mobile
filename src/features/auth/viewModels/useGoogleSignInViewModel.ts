import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Platform } from 'react-native';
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

const UNAVAILABLE_MESSAGE =
  'Google sign-in isn’t available right now. Please use your email and password.';
const FAILED_MESSAGE = 'Google sign-in could not be completed. Please try again.';

/** Same wording as the website (server/modules/auth/google.ts → googleSignInNotice). */
function noticeFor(status: string | undefined) {
  switch (status) {
    case 'existing':
      return 'This email’s Avealo account is connected to a different Google account. Log in with that Google account or with your password.';
    case 'cancelled':
      return undefined; // The user backed out on Google's page: nothing to explain.
    default:
      return FAILED_MESSAGE;
  }
}

function errorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return toFormErrors(error, []).form;
  // An older or misconfigured server: fail gracefully.
  if (error.isMissingEndpoint || error.status === 503) return UNAVAILABLE_MESSAGE;
  // 401: the one-time code was unknown, used, expired or didn't match; a new attempt starts over.
  // 400: the server rejected returnUrl or codeChallenge (logged in development by signIn).
  if (error.status === 401 || error.status === 400) return FAILED_MESSAGE;
  if (error.status === 429) {
    const seconds = error.retryAfterSeconds;
    if (!seconds) return 'Too many sign-in attempts. Please wait a moment and try again.';
    const wait = seconds < 120 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`;
    return `Too many sign-in attempts. Please try again in ${wait}.`;
  }
  return toFormErrors(error, []).form;
}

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
      setError('Google sign-in is available in the Avealo app for iOS and Android.');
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
      // The root layout navigates to home from here, as after a password login.
      startSession(session);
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
