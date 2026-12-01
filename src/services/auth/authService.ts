import { apiRequest } from '../api/apiClient';
import { clearSessionCookie } from '../api/sessionCookie';
import type {
  LoginRequest,
  ResendVerificationResponse,
  Session,
  SignUpRequest,
  User,
} from './authTypes';

/** Calls to the `Authentication` endpoints. No UI state lives here. */
export const authService = {
  /** POST /auth/login/ — starts a session. */
  login(body: LoginRequest) {
    return apiRequest<Session>('/auth/login/', { method: 'POST', body });
  },

  /** POST /auth/sign-up/ — creates the account, starts a session and emails a 6-digit code. */
  signUp(body: SignUpRequest) {
    return apiRequest<Session>('/auth/sign-up/', { method: 'POST', body });
  },

  /** GET /auth/session/ — the signed-in user, or a 401 when there is no valid session. */
  getSession() {
    return apiRequest<Session>('/auth/session/');
  },

  /** POST /auth/logout/ — revokes the session. The local cookie is cleared even if the call fails. */
  async logout() {
    try {
      await apiRequest<void>('/auth/logout/', { method: 'POST' });
    } finally {
      await clearSessionCookie();
    }
  },

  /** POST /auth/verify-email/ */
  verifyEmail(code: string) {
    return apiRequest<User>('/auth/verify-email/', { method: 'POST', body: { code } });
  },

  /**
   * POST /auth/password-reset/request/ — emails a reset link (valid 30 minutes).
   * Errors: 400 (unknown email), 429 TOO_MANY_REQUESTS (retryAfterSeconds), 503.
   */
  requestPasswordReset(email: string) {
    return apiRequest<{ sent: true }>('/auth/password-reset/request/', { method: 'POST', body: { email } });
  },

  /** POST /auth/verify-email/resend/ */
  resendVerificationEmail() {
    return apiRequest<ResendVerificationResponse>('/auth/verify-email/resend/', {
      method: 'POST',
    });
  },
};
