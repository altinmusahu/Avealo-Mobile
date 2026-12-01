import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { apiFetch, apiRequest } from '../api/apiClient';
import type { User } from '../auth/authTypes';
import type {
  EsimDetail,
  EsimSummary,
  OrderSummary,
  PhotoContentType,
  UpdateProfileRequest,
} from './accountTypes';

/** Server limit for profile photos. */
export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** The signed-in user's profile, eSIMs, orders and invoices. */
export const accountService = {
  // ─── Profile (live) ───────────────────────────────────────────────────────

  /** GET /users/me/ */
  getProfile() {
    return apiRequest<User>('/users/me/');
  },

  /**
   * PATCH /users/me/ — returns the updated user.
   * Errors: 400 VALIDATION_ERROR (fieldErrors.nameParts / phoneNumber / locale / preferredCurrency), 401, 404.
   */
  updateProfile(body: UpdateProfileRequest) {
    return apiRequest<User>('/users/me/', { method: 'PATCH', body });
  },

  /**
   * POST /users/me/photo/ — raw image bytes (not multipart). Needs a verified email.
   * The server resizes to 512 px WebP and returns the new relative URL.
   * Errors: 400 VALIDATION_ERROR, 403 (unverified), 413 PHOTO_TOO_LARGE, 503 PHOTO_STORAGE_UNAVAILABLE.
   */
  uploadPhoto(data: Blob, contentType: PhotoContentType) {
    return apiRequest<{ image: string }>('/users/me/photo/', {
      method: 'POST',
      binary: { data, contentType },
    });
  },

  /** DELETE /users/me/photo/ — 204. */
  removePhoto() {
    return apiRequest<void>('/users/me/photo/', { method: 'DELETE' });
  },

  // ─── Account deletion (requested from the backend) ───────────────────────

  /**
   * DELETE /users/me/ — requested. Until it exists this throws an ApiError
   * whose `isMissingEndpoint` is true (the route answers 405 today).
   */
  deleteAccount() {
    return apiRequest<void>('/users/me/', { method: 'DELETE', body: { confirmation: 'DELETE' } });
  },

  // ─── eSIMs and orders (requested from the backend) ───────────────────────
  // Until they exist these throw an ApiError with `isMissingEndpoint`. No mock:
  // fake eSIMs in someone's account would mislead.

  /** GET /users/me/esims/ — newest first, eSIMs still being prepared on top. */
  getEsims() {
    return apiRequest<EsimSummary[]>('/users/me/esims/');
  },

  /** GET /users/me/esims/{id}/ */
  getEsim(id: string) {
    return apiRequest<EsimDetail>(`/users/me/esims/${encodeURIComponent(id)}/`);
  },

  /** GET /users/me/orders/?limit=n — paid orders, newest first. */
  getOrders(limit = 10) {
    return apiRequest<OrderSummary[]>(`/users/me/orders/?limit=${limit}`);
  },

  // ─── Invoices (live) ─────────────────────────────────────────────────────

  /**
   * GET /orders/{orderId}/invoice/ — the PDF of a paid order (404 otherwise).
   * Native: saved to the cache directory; returns its file:// URI to open or share.
   * Web: triggers a browser download; returns null.
   */
  async downloadInvoice(orderId: string, orderNumber: string): Promise<string | null> {
    const response = await apiFetch(`/orders/${encodeURIComponent(orderId)}/invoice/`, {
      accept: 'application/pdf',
    });
    const filename = `Avealo-invoice-${orderNumber}.pdf`;

    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return null;
    }

    const file = new File(Paths.cache, filename);
    if (file.exists) file.delete();
    file.create();
    file.write(new Uint8Array(await response.arrayBuffer()));
    return file.uri;
  },
};
