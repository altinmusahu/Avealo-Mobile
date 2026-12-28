import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import { ApiError, apiFetch, apiPathFromSiteLink, apiRequest, apiRequestPage, type Page } from '../api/apiClient';
import type { User } from '../auth/authTypes';
import type {
  EsimDetail,
  EsimSummary,
  OrderDetail,
  OrderSummary,
  PhotoContentType,
  UpdateProfileRequest,
} from './accountTypes';

/** Orders per page; the server allows 1–100. */
export const ORDERS_PAGE_SIZE = 20;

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

  // ─── Password (live) ──────────────────────────────────────────────────────

  /**
   * POST /users/me/password/ — signs out every other session; this one stays.
   * Errors: 400 VALIDATION_ERROR (fieldErrors.currentPassword = wrong password,
   * fieldErrors.newPassword = same as the current one; no fieldErrors = the
   * account has no password, e.g. Google-only), 401, 429 (5 tries / 15 min).
   */
  changePassword(currentPassword: string, newPassword: string) {
    return apiRequest<{ signedOutSessions: number }>('/users/me/password/', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
  },

  /**
   * POST /users/me/password/set-link/ — emails the signed-in user a 30-minute
   * link to set a new password (forgotten password, or a Google-only account).
   * Errors: 401, 429, 503.
   */
  sendPasswordLink() {
    return apiRequest<{ sent: boolean; email: string }>('/users/me/password/set-link/', { method: 'POST' });
  },

  // ─── Account deletion (requested from the backend) ───────────────────────

  /**
   * DELETE /users/me/ — requested. Until it exists this throws an ApiError
   * whose `isMissingEndpoint` is true (the route answers 405 today).
   */
  deleteAccount() {
    return apiRequest<void>('/users/me/', { method: 'DELETE', body: { confirmation: 'DELETE' } });
  },

  // ─── eSIMs ──────────────────────────────────────────────────────────────

  /** GET /users/me/esims/ — newest first, eSIMs still being prepared on top. */
  getEsims() {
    return apiRequest<EsimSummary[]>('/users/me/esims/');
  },

  /** GET /users/me/esims/{id}/ — with its activation code, history and top-ups. 404 NOT_FOUND as for orders. */
  getEsim(id: string) {
    return apiRequest<EsimDetail>(`/users/me/esims/${encodeURIComponent(id)}/`);
  },

  // ─── Orders (live) ───────────────────────────────────────────────────────
  // Both need a verified email: 403 FORBIDDEN otherwise.

  /** GET /users/me/orders/?page=&pageSize= — the customer's orders, newest first. */
  listOrders(page = 1, pageSize = ORDERS_PAGE_SIZE): Promise<Page<OrderSummary>> {
    return apiRequestPage<OrderSummary>(`/users/me/orders/?page=${page}&pageSize=${pageSize}`);
  },

  /** The newest few orders (My eSIMs → Recent orders). */
  async getRecentOrders(count = 5): Promise<OrderSummary[]> {
    return (await accountService.listOrders(1, count)).items;
  },

  /** GET /users/me/orders/{id}/ — 404 NOT_FOUND for an unknown id or someone else's order. */
  getOrder(id: string) {
    return apiRequest<OrderDetail>(`/users/me/orders/${encodeURIComponent(id)}/`);
  },

  /**
   * The order behind a payment, or null while the payment isn't confirmed: until then the API doesn't
   * list the order and answers 404. The web build only knows the order number, so it looks in the newest orders.
   */
  async findPaidOrder({ orderId, orderNumber }: { orderId?: string; orderNumber?: string }): Promise<OrderDetail | null> {
    const id =
      orderId ?? (await accountService.getRecentOrders(20)).find((order) => order.orderNumber === orderNumber)?.id;
    if (!id) return null;
    try {
      return await accountService.getOrder(id);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'NOT_FOUND') return null;
      throw error;
    }
  },

  // ─── Invoices (live) ─────────────────────────────────────────────────────

  /**
   * GET {invoiceUrl} — the order's PDF invoice, with the session cookie.
   * `invoiceUrl` is the order's link, relative to the site ("/api/orders/{id}/invoice/").
   * Native: saved to the cache directory; returns its file:// URI to open or share.
   * Web: triggers a browser download; returns null.
   */
  async downloadInvoice(invoiceUrl: string, orderNumber: string): Promise<string | null> {
    const path = apiPathFromSiteLink(invoiceUrl);
    if (!path) throw new Error(`Not an API link: ${invoiceUrl}`);
    const response = await apiFetch(path, { accept: 'application/pdf' });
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
