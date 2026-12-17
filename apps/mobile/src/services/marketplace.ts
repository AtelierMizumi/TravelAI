export interface MarketplaceShop {
  id: number;
  ownerUserId: number;
  name: string;
  slug: string;
  description?: string;
  contactEmail?: string;
  contactPhone?: string;
  logoUrl?: string;
  status: string;
}

export interface MarketplaceBookingRecord {
  id: number;
  bookingCode: string;
  customerId: number;
  totalAmount: number;
  currency: string;
  status: "PENDING_PAYMENT" | "CONFIRMED" | "PAYMENT_FAILED" | "CANCELLED" | "EXPIRED";
  travelDate?: string;
  contactName?: string;
  contactPhone?: string;
  expiresAt?: string;
  confirmedAt?: string;
  createdAt: string;
}

export interface MarketplaceBookingItem {
  id: number;
  bookingId: number;
  tourId: number;
  shopId?: number | null;
  tourNameSnapshot: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PaymentTransactionRecord {
  id: number;
  provider: "VNPAY" | "MOMO";
  providerTransactionId?: string | null;
  orderRef: string;
  orderType: "BOOKING" | "SUBSCRIPTION";
  targetId: number;
  userId: number;
  amount: number;
  currency: string;
  status: "INITIATED" | "PENDING" | "SUCCEEDED" | "FAILED" | "CANCELLED" | "REFUNDED";
  responseCode?: string | null;
  paymentUrl?: string | null;
  verifiedAt?: string | null;
  createdAt: string;
}

export interface SubscriptionPlanRecord {
  id: number;
  code: string;
  name: string;
  billingCycle: string;
  durationDays: number;
  price: number;
  description?: string;
  active: boolean;
}

export interface UserSubscriptionRecord {
  id: number;
  userId: number;
  planId: number;
  orderCode: string;
  amount: number;
  startAt?: string | null;
  endAt?: string | null;
  status: "PENDING_PAYMENT" | "ACTIVE" | "EXPIRED" | "CANCELLED";
  auditNote?: string | null;
  createdAt: string;
}

export interface AdBannerView {
  id: number;
  campaignId: number;
  advertiser: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  targetUrl: string;
  placement: string;
  label: string;
}

export interface AdPlacementResponse {
  premium: boolean;
  adsDisabled: boolean;
  banners: AdBannerView[];
}

export interface ShopRevenueResponse {
  shop: MarketplaceShop;
  totalBookings: number;
  totalLedgerEntries: number;
  totalRevenue: number;
  reservedPayouts: number;
  availableBalance: number;
  payoutDisclaimer: string;
  ledgerEntries: {
    id: number;
    bookingId: number;
    amount: number;
    entryType: string;
    status: string;
    note?: string;
    createdAt: string;
  }[];
  payoutRequests: {
    id: number;
    amount: number;
    status: string;
    bankSummary?: string;
    adminNote?: string;
    createdAt: string;
  }[];
}

export const POLL_INTERVAL_MS = 4000;
export const MAX_POLL_ATTEMPTS = 15;

export function isTerminalOrderStatus(status?: string | null): boolean {
  return (
    status === "CONFIRMED" ||
    status === "ACTIVE" ||
    status === "PAYMENT_FAILED" ||
    status === "FAILED" ||
    status === "CANCELLED" ||
    status === "EXPIRED"
  );
}

export function shouldRenderAdPlacement(response?: AdPlacementResponse | null): boolean {
  if (!response) return false;
  if (response.premium || response.adsDisabled) return false;
  return Array.isArray(response.banners) && response.banners.length > 0;
}

export function formatAdLabel(label?: string | null): string {
  const trimmed = (label || "").trim();
  return trimmed.length > 0 ? trimmed : "Quảng cáo";
}

export function bookingStatusLabel(status?: string | null): string {
  switch (status) {
    case "PENDING_PAYMENT":
      return "Đang chờ xác nhận thanh toán (IPN)";
    case "CONFIRMED":
      return "Đã thanh toán & xác nhận";
    case "PAYMENT_FAILED":
      return "Thanh toán thất bại";
    case "CANCELLED":
      return "Đã hủy";
    case "EXPIRED":
      return "Hết hạn thanh toán";
    default:
      return status || "Không xác định";
  }
}
