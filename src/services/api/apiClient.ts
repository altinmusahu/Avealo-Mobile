import { Platform } from 'react-native';
import { API_URL } from '@/config/env';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  getSessionCookie,
  peekSessionCookie,
  readSessionCookie,
  setSessionCookie,
} from './sessionCookie';

/** Error body returned by every Avealo endpoint: `{ error: { code, message, details } }`. */
type ApiErrorBody = {
  error?: { code?: string; message?: string; details?: unknown };
};

export type FieldErrors = Record<string, string[] | undefined>;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** Per-field validation messages (`VALIDATION_ERROR` responses). */
  get fieldErrors(): FieldErrors {
    const details = this.details as { fieldErrors?: FieldErrors } | undefined;
    return details?.fieldErrors ?? {};
  }

  /** Seconds to wait before retrying (`429` responses), when the API says. */
  get retryAfterSeconds(): number | undefined {
    const details = this.details as { retryAfterSeconds?: number } | undefined;
    return typeof details?.retryAfterSeconds === 'number' ? details.retryAfterSeconds : undefined;
  }

  /**
   * The route (or this method on it) doesn't exist on the server: the site's
   * HTML 404 page, or a bare 405. As opposed to the API answering `NOT_FOUND`
   * for a missing record. Used to fall back while backend endpoints are built.
   */
  get isMissingEndpoint(): boolean {
    return (this.status === 404 || this.status === 405) && this.code === 'HTTP_ERROR';
  }
}

export const NETWORK_ERROR_MESSAGE =
  'We could not reach Avealo. Check your internet connection and try again.';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

type RequestOptions = {
  method?: HttpMethod;
  /** Sent as JSON. */
  body?: unknown;
  /** Sent as-is with its own Content-Type (e.g. image bytes). Takes precedence over `body`. */
  binary?: { data: Blob | ArrayBuffer; contentType: string };
  /** Defaults to JSON. */
  accept?: string;
  signal?: AbortSignal;
};

const isNative = Platform.OS !== 'web';

/**
 * iOS / Android call the API directly (no CORS outside browsers).
 * The web build calls its own origin, and src/app/api/[...path]+api.ts forwards to API_URL.
 */
const BASE_URL = isNative ? API_URL : '/api';

/** Full URL for an API path, as this platform must call it. */
export const apiUrl = (path: string) => `${BASE_URL}${path}`;

/**
 * Headers that authenticate a request made outside apiRequest (images, downloads).
 * Native only: on the web the browser sends the cookie itself.
 */
export function sessionHeaders(): Record<string, string> {
  const cookie = isNative ? peekSessionCookie() : null;
  return cookie ? { Cookie: `${SESSION_COOKIE_NAME}=${cookie}` } : {};
}

let onUnauthorized: (() => void) | null = null;

/** Called when an authenticated request comes back 401 (session expired or revoked). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

/**
 * Sends a request with the session and returns the raw Response once it's OK.
 * Handles the session cookie, network errors, 401s and the error envelope.
 * `path` is relative to API_URL, e.g. `/auth/login/`, and keeps the trailing slash.
 */
export async function apiFetch(path: string, options: RequestOptions = {}): Promise<Response> {
  const { method = 'GET', body, binary, accept = 'application/json', signal } = options;

  const headers: Record<string, string> = { Accept: accept };
  if (binary) headers['Content-Type'] = binary.contentType;
  else if (body !== undefined) headers['Content-Type'] = 'application/json';

  const cookie = await getSessionCookie();
  if (cookie) headers.Cookie = `${SESSION_COOKIE_NAME}=${cookie}`;

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      body: binary ? binary.data : body === undefined ? undefined : JSON.stringify(body),
      // Native: we attach the cookie ourselves, so keep the OS cookie jar out of it.
      // Web: let the browser send and store the HttpOnly cookie.
      credentials: isNative ? 'omit' : 'include',
      signal,
    });
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE);
  }

  if (isNative) {
    const next = readSessionCookie(response.headers.get('set-cookie'));
    if (next) await setSessionCookie(next);
    else if (next === null) await clearSessionCookie();
  }

  if (!response.ok) {
    const json = (await response.json().catch(() => null)) as ApiErrorBody | null;
    // A 401 from a signed-in request means the session expired or was revoked.
    // /auth/ endpoints are excluded: there a 401 means wrong credentials or no session yet.
    const sentSession = isNative ? Boolean(cookie) : true;
    if (response.status === 401 && sentSession && !path.startsWith('/auth/')) {
      await clearSessionCookie();
      onUnauthorized?.();
    }
    throw new ApiError(
      response.status,
      json?.error?.code ?? 'HTTP_ERROR',
      json?.error?.message ?? 'Something went wrong. Please try again.',
      json?.error?.details,
    );
  }

  return response;
}

/** Sends a request to the Avealo API and returns the `data` field of the JSON response. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await apiFetch(path, options);
  if (response.status === 204) return undefined as T;
  const json = (await response.json().catch(() => null)) as { data?: T } | null;
  return json?.data as T;
}
