/** Types mirror the Avealo OpenAPI schemas (https://avealo.com/api/docs). */

export type Currency = 'EUR' | 'USD' | 'GBP' | 'CHF';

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
  preferredCurrency: Currency;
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
  preferredCurrency?: Currency;
  acceptTerms: true;
};

export type ResendVerificationResponse = {
  email: string;
  /** ISO date-time, or null when a resend is available now */
  resendAvailableAt: string | null;
};
