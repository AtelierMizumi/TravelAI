import type { AdBannerView, AdPlacementResponse } from "./marketplace";

export interface Banner3DSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  targetUrl: string;
  accent: string;
  isAd?: boolean;
  adBannerId?: number;
  adLabel?: string;
}

export const DEFAULT_HOME_SLIDES: Banner3DSlide[] = [
  {
    id: "featured-danang",
    eyebrow: "TRẢI NGHIỆM 3D · MIỀN TRUNG",
    title: "Cầu Vàng & Bà Nà Hills — Chạm mây Đà Nẵng",
    subtitle: "Đặt tour trực tiếp từ shop lữ hành xác thực, thanh toán VNPay Sandbox an toàn & minh bạch.",
    imageUrl: "/images/journey/02-ba-na-clouds.jpg",
    ctaLabel: "Đặt tour ngay",
    targetUrl: "/marketplace/checkout",
    accent: "#B55028",
  },
  {
    id: "featured-halong",
    eyebrow: "DI SẢN THIÊN NHIÊN THẾ GIỚI",
    title: "Vịnh Hạ Long — Du thuyền 5 sao giữa kỳ quan",
    subtitle: "Khám phá hơn 1.600 hòn đảo đá vôi, theo dõi trạng thái booking realtime và ưu đãi theo mùa.",
    imageUrl: "/images/immersive/destinations/ha-long-hero-desktop.webp",
    ctaLabel: "Khám phá tour",
    targetUrl: "/booking/tours",
    accent: "#C8643B",
  },
  {
    id: "featured-premium",
    eyebrow: "TRAVELAI PREMIUM",
    title: "Hành trình không quảng cáo — Đặc quyền trọn năm",
    subtitle: "Ẩn toàn bộ banner quảng cáo, kích hoạt tự động sau xác nhận IPN từ máy chủ.",
    imageUrl: "/images/immersive/destinations/hoi-an-hero-desktop.webp",
    ctaLabel: "Xem gói Premium",
    targetUrl: "/marketplace/premium",
    accent: "#D97706",
  },
];

export function buildHomeBannerSlides(adResponse?: AdPlacementResponse | null): Banner3DSlide[] {
  const adSlides: Banner3DSlide[] =
    adResponse && !adResponse.premium && !adResponse.adsDisabled
      ? (adResponse.banners || []).map((b: AdBannerView) => ({
          id: `ad-${b.id}`,
          eyebrow: b.advertiser || "ĐỐI TÁC ĐƯỢC TÀI TRỢ",
          title: b.title,
          subtitle: b.subtitle || "Ưu đãi du lịch nổi bật dành cho thành viên TravelAI.",
          imageUrl: b.imageUrl,
          ctaLabel: "Xem ưu đãi",
          targetUrl: b.targetUrl,
          accent: "#f59e0b",
          isAd: true,
          adBannerId: b.id,
          adLabel: b.label?.trim() || "Quảng cáo",
        }))
      : [];
  return [...adSlides, ...DEFAULT_HOME_SLIDES];
}

export function compute3DTilt(
  normX: number,
  normY: number,
  maxRotateX = 7,
  maxRotateY = 10,
): { rotateX: number; rotateY: number; parallaxX: number; parallaxY: number } {
  const cx = Math.max(-1, Math.min(1, normX));
  const cy = Math.max(-1, Math.min(1, normY));
  return {
    rotateX: Number((-cy * maxRotateX).toFixed(2)),
    rotateY: Number((cx * maxRotateY).toFixed(2)),
    parallaxX: Number((cx * 14).toFixed(2)),
    parallaxY: Number((cy * 10).toFixed(2)),
  };
}

export function stepSlideIndex(current: number, delta: number, total: number): number {
  if (total <= 0) return 0;
  return ((current + delta) % total + total) % total;
}
