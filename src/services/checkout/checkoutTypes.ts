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

/** POST /checkout/ */
export type StartCheckoutRequest = {
  /** "P123" / "R123" */
  planId: string;
  /** Catalogue slug, e.g. "switzerland". */
  destination: string;
  /** Required (true) for plans with details.kind === "number". */
  acceptTerms: boolean;
  /**
   * Requested from the backend (not supported yet; ignored until then):
   * "app" makes Stripe come back to an https page that redirects to `returnUrl`.
   */
  client?: 'app';
  returnUrl?: string;
};

export type StartCheckoutResponse = {
  /** Stripe Checkout page, or /checkout/success/?order=… in payment-free test mode. */
  url: string;
  orderNumber: string;
  /** Requested from the backend; today only `orderNumber` is returned. */
  orderId?: string;
};

/** POST /checkout/confirm/ (requested). At least one field. */
export type ConfirmOrderRequest = {
  orderId?: string;
  orderNumber?: string;
  /** Stripe Checkout Session id ("cs_…") from the return URL. */
  sessionId?: string;
};

export type OrderEsim = {
  id: string;
  iccid: string;
  /** LPA activation string ("LPA:1$smdp.example$CODE"); the QR code encodes it. */
  lpa: string;
  status: EsimStatus;
};

export type CheckoutOrderItem = {
  id: string;
  /** "Switzerland · 5 GB · 7 days" */
  label: string;
  status: FulfilmentStatus;
  /** null while the provider is still allocating it. */
  esim: OrderEsim | null;
};

/** The order as the confirm endpoint returns it. */
export type CheckoutOrder = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalMinor: number;
  currency: string;
  email: string;
  /** ISO date-time */
  createdAt: string;
  items: CheckoutOrderItem[];
};
