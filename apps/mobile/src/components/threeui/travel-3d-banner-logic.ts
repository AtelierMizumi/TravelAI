export const THREEUI_REPO_URL = "https://github.com/MengTo/threeui";
export const THREEUI_CANONICAL_SOURCE_URL = "/landing-pages/kage.html";

export const TRAVEL_BANNER_CONTENT = {
  eyebrow: "TRAVELAI · DU LỊCH THÔNG MINH VIỆT NAM",
  title: "Khám phá Việt Nam theo cách hoàn toàn mới",
  subtitle:
    "Trải nghiệm du lịch thông minh cùng AI — khám phá địa điểm, văn hóa và hành trình dành riêng cho bạn.",
  primaryCta: {
    label: "Khám phá ngay",
    href: "/explore",
  },
  secondaryCta: {
    label: "Lập lịch trình AI",
    href: "/ai-chat",
  },
} as const;

/**
 * Clamps pointer/touch coordinates into the viewport bounds of the ThreeUI
 * WebGL iframe so the original ThreeUI camera reacts smoothly without
 * wobbling or hijacking vertical page scroll.
 */
export function mapClientPointToFrame(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
  const y = Math.max(0, Math.min(rect.height, clientY - rect.top));
  return { x: Math.round(x), y: Math.round(y) };
}
