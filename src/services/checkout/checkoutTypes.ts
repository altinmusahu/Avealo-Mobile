/** Order states, as the backend's Prisma enums. */
export type OrderStatus =
  | 'PENDING'
  | 'PAID'
  | 'FULFILLED'
  | 'PARTIALLY_FULFILLED'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type FulfilmentStatus = 'PENDING' | 'PROCESSING' | 'FULFILLED' | 'FAILED';

export type EsimStatus = 'PROVISIONING' | 'READY' | 'ACTIVE' | 'DEPLETED' | 'EXPIRED' | 'CANCELLED';

type PaymentRequest = {
  /** The original price in US cents, never a converted amount. If it has changed since, the answer is 409. */
  priceMinor: number;
  /** Paysera's page with every way to pay. */
  method: 'other';
};

/** POST /checkout/ */
export type StartCheckoutRequest = PaymentRequest & {
  /** "esim-180-1024mb-7d" */
  planId: string;
  /** Catalogue slug, e.g. "switzerland". */
  destination: string;
};

/** POST /users/me/esims/{id}/top-ups/ */
export type StartTopUpRequest = PaymentRequest & {
  /** One of the eSIM's topUpOptions. */
  optionId: string;
};

/** Where to pay: Paysera's page, or a card window that only works on the website. */
export type StartPaymentResponse =
  | { url: string; orderNumber: string }
  | { window: { data: string; sign: string }; successUrl: string; orderNumber: string };
