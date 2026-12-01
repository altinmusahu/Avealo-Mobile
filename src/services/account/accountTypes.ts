import type { EsimStatus, OrderStatus } from '../checkout/checkoutTypes';

/**
 * Mirrors the web's account types (../Avealo/lib/account/types.ts), with dates
 * as ISO strings because they arrive as JSON.
 */
export type EsimSummary = {
  /** "pending-…" while the eSIM is still being allocated. */
  id: string;
  countryName: string;
  /** Three-letter tile label, e.g. "ZRH". */
  code: string;
  /** Lowercase ISO code for the flag ("ch"); null for regional and global plans. */
  flagCode: string | null;
  planName: string;
  /** null = unlimited */
  dataTotalMb: number | null;
  dataUsedMb: number;
  validityDays: number;
  status: EsimStatus;
  /** Set once the eSIM is active and its validity clock is running. */
  expiresAt: string | null;
};

export type EsimDetail = EsimSummary & {
  iccid: string | null;
  /** LPA string for the QR code; null while provisioning. */
  lpaString: string | null;
  providerName: string;
  orderNumber: string;
  purchasedAt: string;
  usageUpdatedAt: string | null;
};

export type OrderSummary = {
  id: string;
  orderNumber: string;
  createdAt: string;
  /** "Japan · Nomad 10 GB" */
  item: string;
  status: OrderStatus;
  totalMinor: number;
  currency: string;
  /** Path of the PDF invoice (relative to the API), null until paid. */
  invoiceUrl: string | null;
};

/** PATCH /users/me/ — every field optional; the server rejects unknown keys. */
export type UpdateProfileRequest = {
  nameParts?: { firstName: string; lastName: string };
  phoneNumber?: string | null;
  /** "en", "de", "fr", "it", "sq" (or "de-CH" style). */
  locale?: string;
  preferredCurrency?: 'EUR' | 'USD' | 'GBP' | 'CHF';
};

/** Image types POST /users/me/photo/ accepts, sent as raw bytes. */
export type PhotoContentType = 'image/jpeg' | 'image/png' | 'image/webp';
