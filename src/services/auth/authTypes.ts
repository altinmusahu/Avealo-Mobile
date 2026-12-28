import type { DisplayCurrency } from '../currency/currencyTypes';

/** Types mirror the Avealo OpenAPI schemas (https://avealo.com/api/docs). */

export type User = {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  image: string | null;
  role: 'CUSTOMER' | 'ADMIN';
  locale: string;
  /** Read it with toDisplayCurrency: accounts from before may still have "GBP", which isn't offered any more. */
  preferredCurrency: string;
  createdAt: string;
};

export type Session = {
  user: User;
  /** ISO date-time */
  expiresAt: string;
};

export type LoginRequest = {
  email: string;
  password: string;
  rememberMe?: boolean;
};

export type SignUpRequest = {
  email: string;
  /** 8–128 characters */
  password: string;
  name?: string;
  preferredCurrency?: DisplayCurrency;
  acceptTerms: true;
};

export type ResendVerificationResponse = {
  email: string;
  /** ISO date-time, or null when a resend is available now */
  resendAvailableAt: string | null;
};

export type GoogleAppStartRequest = {
  /** Where the backend sends the browser back to: avealo://auth/google (exp://…/--/auth/google in Expo Go). */
  returnUrl: string;
  /** base64url(SHA-256(codeVerifier)). Binds the one-time code to this app. */
  codeChallenge: string;
};

export type GoogleAppStartResponse = {
  /** Page to open in the in-app browser; it continues to Google's account chooser. */
  url: string;
};

export type GoogleAppExchangeRequest = {
  /** One-time code from the returnUrl's `?code=`. */
  code: string;
  /** The secret whose hash was sent as codeChallenge. */
  codeVerifier: string;
};
