import type { ThemeMode } from "./theme-tokens";

export interface SponsoredItemLike {
  id: string;
  targetKind: "TOUR" | "HOTEL";
  targetId: number;
  headline: string;
  sponsoredLabel: string;
}

export type TierCode = "FREE" | "PLUS" | "VIP";

export interface TierPalette {
  code: TierCode;
  cardBg: string;
  cardBorder: string;
  cardBorderSelected: string;
  headingText: string;
  bodyText: string;
  priceText: string;
  mutedText: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  heroBg: string;
  heroSubBg: string;
  heroBorder: string;
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
  heroStatLabel: string;
  heroStatValue: string;
  ctaBg: string;
  ctaText: string;
  heroCtaBg: string;
  heroCtaText: string;
  ctaSecondaryBg: string;
  ctaSecondaryBorder: string;
  ctaSecondaryText: string;
}

export const TIER_PALETTES: Record<TierCode, TierPalette> = {
  FREE: {
    code: "FREE",
    cardBg: "#FFFDF8",
    cardBorder: "#E5D9C3",
    cardBorderSelected: "#A64822",
    headingText: "#1E2528",
    bodyText: "#4A4036",
    priceText: "#1E2528",
    mutedText: "#62564A",
    badgeBg: "#F3EAD9",
    badgeBorder: "#D9CBB2",
    badgeText: "#3A3129",
    heroBg: "#2B1E16",
    heroSubBg: "#39291E",
    heroBorder: "#D99B38",
    heroEyebrow: "#FDE68A",
    heroTitle: "#FFFDF8",
    heroBody: "#EDE2D0",
    heroStatLabel: "#E5D4BE",
    heroStatValue: "#FDE68A",
    ctaBg: "#A64822",
    ctaText: "#FFFDF8",
    heroCtaBg: "#F2B863",
    heroCtaText: "#1E1610",
    ctaSecondaryBg: "#FEF3C7",
    ctaSecondaryBorder: "#D97706",
    ctaSecondaryText: "#78350F",
  },
  PLUS: {
    code: "PLUS",
    cardBg: "#FFFBF4",
    cardBorder: "#E0A583",
    cardBorderSelected: "#A64822",
    headingText: "#5A2410",
    bodyText: "#4A352A",
    priceText: "#9E421E",
    mutedText: "#62564A",
    badgeBg: "#FCEEE5",
    badgeBorder: "#C8643B",
    badgeText: "#8C3616",
    heroBg: "#5A2410",
    heroSubBg: "#6E2E16",
    heroBorder: "#E89C6E",
    heroEyebrow: "#FDE0CE",
    heroTitle: "#FFFDF8",
    heroBody: "#FBECE2",
    heroStatLabel: "#F8D7C4",
    heroStatValue: "#FFFDF8",
    ctaBg: "#A64822",
    ctaText: "#FFFDF8",
    heroCtaBg: "#FBECE2",
    heroCtaText: "#5A2410",
    ctaSecondaryBg: "#FCEEE5",
    ctaSecondaryBorder: "#C8643B",
    ctaSecondaryText: "#8C3616",
  },
  VIP: {
    code: "VIP",
    cardBg: "#FFFDF5",
    cardBorder: "#D99B38",
    cardBorderSelected: "#9A6708",
    headingText: "#2A1F14",
    bodyText: "#4A3A28",
    priceText: "#8A530B",
    mutedText: "#62564A",
    badgeBg: "#261C12",
    badgeBorder: "#D99B38",
    badgeText: "#F4BD58",
    heroBg: "#231911",
    heroSubBg: "#312318",
    heroBorder: "#E0A43E",
    heroEyebrow: "#F4BD58",
    heroTitle: "#FFFDF8",
    heroBody: "#EDE0CE",
    heroStatLabel: "#DFCBB2",
    heroStatValue: "#F4BD58",
    ctaBg: "#231911",
    ctaText: "#F4BD58",
    heroCtaBg: "#F4BD58",
    heroCtaText: "#1C140D",
    ctaSecondaryBg: "#FEF3C7",
    ctaSecondaryBorder: "#B45309",
    ctaSecondaryText: "#78350F",
  },
};

export const DARK_TIER_PALETTES: Record<TierCode, TierPalette> = {
  FREE: {
    code: "FREE",
    cardBg: "#1A2220",
    cardBorder: "#34423E",
    cardBorderSelected: "#E58A61",
    headingText: "#FBF4E6",
    bodyText: "#DDD2C2",
    priceText: "#FBF4E6",
    mutedText: "#C5B8A5",
    badgeBg: "#222C29",
    badgeBorder: "#3F504B",
    badgeText: "#FBF4E6",
    heroBg: "#19211F",
    heroSubBg: "#222C29",
    heroBorder: "#D99B38",
    heroEyebrow: "#F4BD58",
    heroTitle: "#FBF4E6",
    heroBody: "#DDD2C2",
    heroStatLabel: "#C5B8A5",
    heroStatValue: "#F4BD58",
    ctaBg: "#E58A61",
    ctaText: "#17120E",
    heroCtaBg: "#F4BD58",
    heroCtaText: "#17120E",
    ctaSecondaryBg: "#2D2315",
    ctaSecondaryBorder: "#D99B38",
    ctaSecondaryText: "#FDE68A",
  },
  PLUS: {
    code: "PLUS",
    cardBg: "#221E1B",
    cardBorder: "#8A4D33",
    cardBorderSelected: "#E58A61",
    headingText: "#FBF4E6",
    bodyText: "#DFCFC0",
    priceText: "#F29D74",
    mutedText: "#C5B8A5",
    badgeBg: "#34241B",
    badgeBorder: "#C8643B",
    badgeText: "#FAD2BC",
    heroBg: "#261B16",
    heroSubBg: "#33231C",
    heroBorder: "#E58A61",
    heroEyebrow: "#F5B899",
    heroTitle: "#FBF4E6",
    heroBody: "#DFCFC0",
    heroStatLabel: "#D7C3B0",
    heroStatValue: "#FBF4E6",
    ctaBg: "#E58A61",
    ctaText: "#17120E",
    heroCtaBg: "#F5B899",
    heroCtaText: "#17120E",
    ctaSecondaryBg: "#34241B",
    ctaSecondaryBorder: "#E58A61",
    ctaSecondaryText: "#FAD2BC",
  },
  VIP: {
    code: "VIP",
    cardBg: "#1F1D17",
    cardBorder: "#D99B38",
    cardBorderSelected: "#F4BD58",
    headingText: "#FBF4E6",
    bodyText: "#E2D6C3",
    priceText: "#F4BD58",
    mutedText: "#C5B8A5",
    badgeBg: "#2E2514",
    badgeBorder: "#D99B38",
    badgeText: "#FDE68A",
    heroBg: "#1B1710",
    heroSubBg: "#282218",
    heroBorder: "#F4BD58",
    heroEyebrow: "#F4BD58",
    heroTitle: "#FBF4E6",
    heroBody: "#E2D6C3",
    heroStatLabel: "#D4C5AE",
    heroStatValue: "#F4BD58",
    ctaBg: "#F4BD58",
    ctaText: "#17120E",
    heroCtaBg: "#F4BD58",
    heroCtaText: "#17120E",
    ctaSecondaryBg: "#2E2514",
    ctaSecondaryBorder: "#D99B38",
    ctaSecondaryText: "#FDE68A",
  },
};

export const MONETIZATION_ACCENTS = {
  savingsBg: "#E6F4EC",
  savingsBorder: "#86EFAC",
  savingsText: "#166534",
  savingsOnDark: "#6EE7B7",
  sponsoredBg: "#FEF3C7",
  sponsoredBorder: "#D97706",
  sponsoredText: "#8F530B",
} as const;

export const DARK_MONETIZATION_ACCENTS = {
  savingsBg: "#152B20",
  savingsBorder: "#2E6B4B",
  savingsText: "#6EE7B7",
  savingsOnDark: "#6EE7B7",
  sponsoredBg: "#2D2315",
  sponsoredBorder: "#D99B38",
  sponsoredText: "#FDE68A",
} as const;

export function getMonetizationAccents(mode: ThemeMode = "light") {
  return mode === "dark" ? DARK_MONETIZATION_ACCENTS : MONETIZATION_ACCENTS;
}

export function getTierPalette(tier?: string | null, mode: ThemeMode = "light"): TierPalette {
  const map = mode === "dark" ? DARK_TIER_PALETTES : TIER_PALETTES;
  const normalized = (tier || "FREE").trim().toUpperCase();
  if (normalized === "VIP") return map.VIP;
  if (normalized === "PLUS") return map.PLUS;
  return map.FREE;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function wcagContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export interface TimelineCategoryStyle {
  icon:
    | "sunny-outline"
    | "airplane-outline"
    | "restaurant-outline"
    | "bed-outline"
    | "compass-outline"
    | "map-outline"
    | "camera-outline";
  bg: string;
  fg: string;
}

export function timelineCategoryVisual(
  category?: string | null,
  mode: ThemeMode = "light",
): TimelineCategoryStyle {
  const key = (category || "SIGHT").trim().toUpperCase();
  if (mode === "dark") {
    switch (key) {
      case "WAKE":
        return { icon: "sunny-outline", bg: "#2D2315", fg: "#F4BD58" };
      case "TRANSIT":
        return { icon: "airplane-outline", bg: "#2B1E18", fg: "#F29D74" };
      case "FOOD":
        return { icon: "restaurant-outline", bg: "#2B1D24", fg: "#F0A6CA" };
      case "STAY":
        return { icon: "bed-outline", bg: "#2F2117", fg: "#F5B88E" };
      case "TOUR":
        return { icon: "map-outline", bg: "#1E2B25", fg: "#7AD6A7" };
      case "NIGHT":
        return { icon: "camera-outline", bg: "#262319", fg: "#F5CE78" };
      default:
        return { icon: "compass-outline", bg: "#1E2A22", fg: "#6EE7B7" };
    }
  }
  switch (key) {
    case "WAKE":
      return { icon: "sunny-outline", bg: "#FEF3C7", fg: "#8F530B" };
    case "TRANSIT":
      return { icon: "airplane-outline", bg: "#FCEEE5", fg: "#9E421E" };
    case "FOOD":
      return { icon: "restaurant-outline", bg: "#F9EAEF", fg: "#832A52" };
    case "STAY":
      return { icon: "bed-outline", bg: "#FFEDD5", fg: "#9A3412" };
    case "TOUR":
      return { icon: "map-outline", bg: "#F3EAD9", fg: "#5A3E24" };
    case "NIGHT":
      return { icon: "camera-outline", bg: "#EFE5D6", fg: "#4A3A28" };
    default:
      return { icon: "compass-outline", bg: "#E6F4EC", fg: "#1E6B45" };
  }
}

export function subscriptionBadgeLabel(tier?: string | null): string | null {
  if (!tier) return null;
  const normalized = tier.trim().toUpperCase();
  if (normalized === "PLUS") return "⭐ Plus";
  if (normalized === "VIP") return "💎 Explorer";
  return null;
}

export function headerProfileLabel(
  isLoggedIn: boolean,
  tier?: string | null,
  planName?: string | null,
): string {
  if (!isLoggedIn) return "Đăng nhập";
  const normalized = (tier || "FREE").trim().toUpperCase();
  if (normalized === "VIP") return "Explorer VIP";
  if (normalized === "PLUS") return "TravelAI Plus";
  if (planName && normalized !== "FREE") return planName;
  return "Hồ sơ";
}

export function calculateCtrPercent(impressions: number, clicks: number): number {
  if (!Number.isFinite(impressions) || impressions <= 0 || !Number.isFinite(clicks) || clicks <= 0) {
    return 0;
  }
  return Math.round((clicks / impressions) * 1000) / 10;
}

export function prioritizeSponsoredCatalog<T extends { id: number }>(
  items: T[],
  sponsored: SponsoredItemLike[] | null | undefined,
  kind: "TOUR" | "HOTEL",
): { item: T; campaign: SponsoredItemLike | null }[] {
  const byTarget = new Map<number, SponsoredItemLike>();
  for (const camp of sponsored || []) {
    if (camp.targetKind === kind && !byTarget.has(camp.targetId)) {
      byTarget.set(camp.targetId, camp);
    }
  }
  const promoted: { item: T; campaign: SponsoredItemLike | null }[] = [];
  const regular: { item: T; campaign: SponsoredItemLike | null }[] = [];
  for (const item of items) {
    const camp = byTarget.get(item.id) || null;
    if (camp) promoted.push({ item, campaign: camp });
    else regular.push({ item, campaign: null });
  }
  return [...promoted, ...regular];
}

export function computeMemberPrice(price: number, discountPercent = 0) {
  const safePrice = Number.isFinite(price) && price > 0 ? Math.round(price) : 0;
  const pct = Number.isFinite(discountPercent) && discountPercent > 0 ? discountPercent : 0;
  if (safePrice === 0 || pct === 0) {
    return {
      originalPrice: safePrice,
      memberPrice: safePrice,
      savedAmount: 0,
      hasDiscount: false,
    };
  }
  const savedAmount = Math.floor((safePrice * pct + 50) / 100);
  const memberPrice = Math.max(0, safePrice - savedAmount);
  return {
    originalPrice: safePrice,
    memberPrice,
    savedAmount,
    hasDiscount: savedAmount > 0,
  };
}

export function vipTeaserPrice(price: number, vipPercent = 10) {
  const result = computeMemberPrice(price, vipPercent);
  return {
    vipPrice: result.memberPrice,
    savedAmount: result.savedAmount,
    vipPercent,
  };
}

export const MAX_ADMIN_CATALOG_PRICE_VND = 100_000_000;

export function parseAdminVndPrice(raw: string | number | null | undefined): number {
  const text = String(raw ?? "").trim();
  if (!text || !/^\d+$/.test(text)) {
    throw new Error(
      "Vui lòng nhập mức giá VND nguyên không âm hợp lệ (chỉ gồm chữ số, ví dụ 99000).",
    );
  }
  const parsed = Number(text);
  if (
    !Number.isInteger(parsed) ||
    !Number.isSafeInteger(parsed) ||
    parsed < 0 ||
    parsed > MAX_ADMIN_CATALOG_PRICE_VND
  ) {
    throw new Error("Mức giá VND vượt giới hạn cho phép (tối đa 100.000.000 VND).");
  }
  return parsed;
}

// Ported from TravelAI (WBS subscription rules); the monetization test pins it.
export interface ActiveSubscriptionLike {
  planCode: string;
  planName: string;
  discountPercent: number;
  waiveFirstRescheduleFee?: boolean;
  status?: string;
  expiresAt?: string | null;
}

export interface TargetPlanLike {
  code: string;
  name: string;
  durationDays: number;
  discountPercent: number;
  waiveFirstRescheduleFee?: boolean;
}

export interface SubscriptionTransitionInfo {
  kind: "NEW" | "RENEW" | "UPGRADE" | "DOWNGRADE";
  remainingDays: number;
  canPurchase: boolean;
  warningMessage: string | null;
}

export function evaluateSubscriptionTransition(
  current: ActiveSubscriptionLike | null | undefined,
  target: TargetPlanLike | null | undefined,
  nowMs = Date.now(),
): SubscriptionTransitionInfo {
  if (
    !current ||
    !target ||
    current.status !== "ACTIVE" ||
    !current.planCode ||
    current.planCode === "FREE"
  ) {
    return { kind: "NEW", remainingDays: 0, canPurchase: true, warningMessage: null };
  }
  let remainingDays = 1;
  if (current.expiresAt) {
    const diffMs = new Date(current.expiresAt).getTime() - nowMs;
    if (!Number.isFinite(diffMs) || diffMs <= 0) {
      return { kind: "NEW", remainingDays: 0, canPurchase: true, warningMessage: null };
    }
    remainingDays = Math.max(1, Math.ceil(diffMs / 86_400_000));
  }
  if (current.planCode === target.code) {
    return { kind: "RENEW", remainingDays, canPurchase: true, warningMessage: null };
  }
  const isDowngrade =
    current.discountPercent !== target.discountPercent
      ? current.discountPercent > target.discountPercent
      : (current.planCode === "VIP" && target.code !== "VIP") ||
        (Boolean(current.waiveFirstRescheduleFee) && !target.waiveFirstRescheduleFee);

  if (isDowngrade) {
    return {
      kind: "DOWNGRADE",
      remainingDays,
      canPurchase: false,
      warningMessage: `Bạn đang sở hữu gói cao hơn (${current.planName}) còn ${remainingDays} ngày hiệu lực. Không thể hạ xuống ${target.name} khi gói hiện tại còn hạn.`,
    };
  }
  return {
    kind: "UPGRADE",
    remainingDays,
    canPurchase: true,
    warningMessage: `Lưu ý nâng cấp gói: Gói ${current.planName} hiện tại còn ${remainingDays} ngày hiệu lực sẽ được nâng lên ${target.name} và cộng bù toàn bộ ${remainingDays} ngày còn lại vào chu kỳ ${target.durationDays} ngày mới.`,
  };
}
