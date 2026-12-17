// The marketplace screens call /api/marketplace/*, which the TravelAI backend does not implement.
// Keep their profile entry points hidden until the backend routes exist.
export const MARKETPLACE_ENABLED = false;

export const MARKETPLACE_ENTRY_TILES = [
  { href: "/marketplace/checkout", label: "Đặt tour VNPay" },
  { href: "/marketplace/premium", label: "Gói Premium" },
  { href: "/marketplace/shop", label: "Shop Dashboard" },
] as const;

export function marketplaceTilesVisible(): boolean {
  return MARKETPLACE_ENABLED;
}
