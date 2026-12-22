import { TRIP } from "../hero-journey/data.js";
import { readableOnDark } from "./contrast.js";
import type { CatalogItem, Place } from "./types";

export interface HeroAiQuotaLike {
  unlimited?: boolean;
  remaining: number | null;
  dailyLimit: number | null;
  usedToday?: number;
}

export interface HeroSponsoredCampaignLike {
  id: string;
  headline: string;
  targetKind: "TOUR" | "HOTEL";
  targetId: number;
  targetName?: string;
  targetProvince?: string | null;
  targetLocation?: string | null;
  targetImage?: string | null;
  targetPrice?: number | null;
  sponsoredLabel?: string | null;
}

type AiQuotaStatus = HeroAiQuotaLike;
type PublicSponsoredCampaign = HeroSponsoredCampaignLike;

export interface HeroCultureRegionInput {
  id: string;
  name: string;
  dishes: {
    id: string;
    name: string;
    tagline: string;
    story: string;
    enjoyArea: string;
    mapsQuery: string;
    imageUrl: string;
  }[];
}

function calcMemberPrice(price: number, discountPercent = 0): number {
  const safePrice = Number.isFinite(price) && price > 0 ? Math.round(price) : 0;
  const pct = Number.isFinite(discountPercent) && discountPercent > 0 ? discountPercent : 0;
  if (safePrice === 0 || pct === 0) return safePrice;
  const savedAmount = Math.floor((safePrice * pct + 50) / 100);
  return Math.max(0, safePrice - savedAmount);
}

export const HERO_API_TIMEOUT_MS = 2000;
export const HERO_API_CACHE_KEY = "travelai_hj_api_cache_v1";
export const HERO_ACTIVE_STAGE_KEY = "travelai_hj_stage_v1";
export const HERO_INTRO_SEEN_KEY = "travelai_hj_intro_seen_v1";
export const HERO_QUOTA_EXHAUSTED_MESSAGE =
  "Bạn đã dùng hết 10 lượt AI miễn phí hôm nay. Nâng cấp gói TravelAI Plus hoặc Explorer VIP để mở không giới hạn.";

export interface HeroLandmarkItem {
  id: string;
  placeId?: number;
  landmarkCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  name: string;
  img: string;
  short: string;
  desc: string;
  history: string;
  hours: string;
  price: string;
  address: string;
  mapUrl: string;
  attribution?: string;
  license?: string;
  isSponsored?: boolean;
  sponsoredBadge?: string;
  campaignId?: string;
  targetKind?: "TOUR" | "HOTEL";
  targetId?: number;
}

export interface HeroDishItem {
  id: string;
  name: string;
  img: string;
  short: string;
  desc: string;
  taste: string;
  price: string;
  whereToEat: string;
  mapUrl: string;
  attribution?: string;
  license?: string;
}

export interface HeroServiceDeal {
  id: number;
  kind: "TOUR" | "HOTEL";
  name: string;
  province?: string | null;
  location?: string | null;
  price: number;
  memberPrice: number;
  vipTeaserPrice: number;
  rating?: number;
}

export interface HeroDestination {
  slug: string;
  tourQuery: string;
  province: string;
  key: string;
  region: string;
  bg: string;
  line: string;
  ink: string;
  accent: string;
  dark: boolean;
  heroOrder: number;
  leadPlaceId?: number;
  landmarks: HeroLandmarkItem[];
  dishes: HeroDishItem[];
  tours: HeroServiceDeal[];
  hotels: HeroServiceDeal[];
  sponsoredCampaign?: PublicSponsoredCampaign | null;
}

export interface HeroProvinceGroup {
  province: string;
  placeCount?: number;
  heroOrder?: number | null;
  heroTagline?: string | null;
  heroAccent?: string | null;
  heroImageUrl?: string | null;
  places?: Place[];
}

export interface HeroSyncResult {
  destinations: HeroDestination[];
  source: "api" | "fallback";
  cachedAt: number;
}

export function normalizeHeroText(value?: string | null): string {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function slugifyHero(value?: string | null): string {
  return normalizeHeroText(value).replace(/\s+/g, "-") || "diem-den";
}

function defaultHeroAccent(index: number): string {
  const palette = ["#F2B863", "#7CC7E8", "#98D8B1", "#38BDF8", "#F59E0B"];
  return palette[index % palette.length];
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function clearHeroSyncCache() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(HERO_API_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function saveActiveHeroStage(slug: string) {
  const storage = getStorage();
  if (!storage || !slug) return;
  try {
    storage.setItem(HERO_ACTIVE_STAGE_KEY, slug);
  } catch {
    // ignore storage errors
  }
}

export function readActiveHeroStage(destinations: Pick<HeroDestination, "slug">[]): number {
  const storage = getStorage();
  if (!storage || !destinations.length) return 0;
  try {
    const saved = storage.getItem(HERO_ACTIVE_STAGE_KEY);
    if (!saved) return 0;
    const found = destinations.findIndex((d) => d.slug === saved);
    return found >= 0 ? found : 0;
  } catch {
    return 0;
  }
}

export function hasSeenHeroIntro(): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    return storage.getItem(HERO_INTRO_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markHeroIntroSeen() {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(HERO_INTRO_SEEN_KEY, "1");
  } catch {
    // ignore
  }
}

function placeMatchesDestination(
  place: Place,
  preset: {
    slug: string;
    province: string;
    key: string;
    tourQuery?: string;
    landmarks?: { id: string; name: string }[];
  },
): boolean {
  const normPlace = normalizeHeroText(`${place.name} ${place.province || ""} ${place.landmarkCode || ""}`);
  if (!normPlace) return false;
  const normKey = normalizeHeroText(preset.key);
  const normSlug = normalizeHeroText(preset.slug);
  const normTourQuery = normalizeHeroText(preset.tourQuery || "");
  const normProv = normalizeHeroText(preset.province);

  if (normKey && normPlace.includes(normKey)) return true;
  if (normSlug && normPlace.includes(normSlug)) return true;
  if (normTourQuery && normPlace.includes(normTourQuery)) return true;

  if (
    (preset.landmarks || []).some((lm) => {
      const lmId = normalizeHeroText(lm.id);
      const lmName = normalizeHeroText(lm.name);
      return (lmId && normPlace.includes(lmId)) || (lmName && normPlace.includes(lmName));
    })
  ) {
    return true;
  }

  const isWholeProvinceStage =
    Boolean(normProv) &&
    (normProv === normKey || (Boolean(normTourQuery) && normProv.includes(normTourQuery)));
  return isWholeProvinceStage && normPlace.includes(normProv);
}

function itemMatchesProvince(
  item: { province?: string | null; location?: string | null; name?: string | null },
  dest: { province: string; key: string; tourQuery: string },
): boolean {
  const hay = normalizeHeroText(`${item.province || ""} ${item.location || ""} ${item.name || ""}`);
  if (!hay) return false;
  const tokens = [dest.province, dest.key, dest.tourQuery]
    .map(normalizeHeroText)
    .filter(Boolean);
  if (normalizeHeroText(dest.key) === "hoi an" && (hay.includes("hoi an") || hay.includes("quang nam") || hay.includes("da nang"))) return true;
  if (normalizeHeroText(dest.province) === "thua thien hue" && hay.includes("hue")) return true;
  return tokens.some((tok) => hay.includes(tok));
}

function toServiceDeals(
  items: CatalogItem[],
  kind: "TOUR" | "HOTEL",
  dest: { province: string; key: string; tourQuery: string },
  discountPercent: number,
): HeroServiceDeal[] {
  return items
    .filter((item) => (!item.status || item.status === "active") && itemMatchesProvince(item, dest))
    .slice(0, 4)
    .map((item) => ({
      id: item.id,
      kind,
      name: item.name,
      province: item.province,
      location: item.location,
      price: Number(item.price || 0),
      memberPrice: calcMemberPrice(Number(item.price || 0), discountPercent),
      vipTeaserPrice: calcMemberPrice(Number(item.price || 0), 10),
      rating: item.rating,
    }));
}

function preferLocalAsset(candidateUrl?: string | null, localFallback?: string | null): string {
  const clean = (candidateUrl || "").trim();
  if (clean.startsWith("/")) return clean;
  if (localFallback && localFallback.trim()) return localFallback.trim();
  return clean || "/images/hero-journey/HoiAn/mainHoiAn.jpg";
}

/** A catalogue place is shown with its own photo; the province picture only stands in when it has none. */
function placePhoto(place: Pick<Place, "imageUrl">, fallback: string): string {
  const own = (place.imageUrl || "").trim();
  return own && !own.startsWith("https://images.unsplash.com/") ? own : fallback;
}

/** The light theme's night card, the lighter of the two, so the accent also reads on the dark theme's. */
const NIGHT = "#171412";
const LANTERN = "#F2B863";

/** Accents label the dark destination card and sit under dark button text; admins may enter any color. */
function heroAccent(color?: string | null, min?: number): string {
  return readableOnDark(color, NIGHT, LANTERN, min);
}

/** On the web the label lies on a photo, so curated accents are as light as those of the home page. */
const ON_PHOTO = 9;

/** "Lăng Khải Định (Ứng Lăng)" and "Lăng Khải Định" are one landmark; "Sa Pa" and "Thổ cẩm vùng cao Sa Pa" are two. */
function isSameLandmark(a: string, b: string): boolean {
  const words = (name: string) => normalizeHeroText(name.replace(/\(.*?\)/g, " ")).split(" ").filter(Boolean);
  const [short, long] = [words(a), words(b)].sort((x, y) => x.length - y.length);
  return short.length > 0 && long.length - short.length <= 2 && short.every((word) => long.includes(word));
}

function buildDishesForDestination(
  province: string,
  key: string,
  fallbackDishes?: HeroDishItem[],
  cultureRegions: {
    id: string;
    name: string;
    dishes: {
      id: string;
      name: string;
      tagline: string;
      story: string;
      enjoyArea: string;
      mapsQuery: string;
      imageUrl: string;
      attribution?: string;
      license?: string;
    }[];
  }[] = [],
): HeroDishItem[] {
  const normProv = normalizeHeroText(province);
  const normKey = normalizeHeroText(key);
  const matchedRegion = cultureRegions.find((region) => {
    const rNorm = normalizeHeroText(region.name);
    return (
      (normKey && (normKey.includes(rNorm) || rNorm.includes(normKey))) ||
      (normProv && (normProv.includes(rNorm) || rNorm.includes(normProv)))
    );
  });

  if (matchedRegion && matchedRegion.dishes.length > 0 && !fallbackDishes?.length) {
    return matchedRegion.dishes.map((dish) => ({
      id: dish.id,
      name: dish.name,
      img: dish.imageUrl,
      short: dish.tagline,
      desc: dish.story,
      taste: dish.tagline,
      price: "Đặc sản địa phương",
      whereToEat: dish.enjoyArea,
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(dish.mapsQuery)}`,
      attribution: dish.attribution,
      license: dish.license,
    }));
  }

  if (fallbackDishes && fallbackDishes.length > 0) {
    return fallbackDishes.map((d) => ({ ...d }));
  }

  return [
    {
      id: `${slugifyHero(key)}-am-thuc`,
      name: `Ẩm thực ${key}`,
      img: "/images/culture/pho-ha-noi.jpg",
      short: `Hương vị bản địa đặc trưng vùng ${province || key}.`,
      desc: `Khám phá các món ăn truyền thống nổi tiếng được du khách yêu thích khi ghé thăm ${key}.`,
      taste: "Đậm đà hương vị địa phương",
      price: "35.000₫ – 120.000₫",
      whereToEat: `Chợ trung tâm & khu ẩm thực ${key}`,
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(`Đặc sản ${key}`)}`,
    },
  ];
}

export function buildFallbackHeroDestinations(_discountPercent = 0): HeroDestination[] {
  return TRIP.destinations.map((dest, index) => ({
    ...dest,
    ink: "#F8FAFC",
    heroOrder: index + 1,
    landmarks: dest.landmarks.map((lm) => ({ ...lm })),
    dishes: dest.dishes.map((ds) => ({ ...ds })),
    tours: [],
    hotels: [],
    sponsoredCampaign: null,
  }));
}

export function buildHeroDestinationsFromApi({
  provinces = [],
  places = [],
  tours = [],
  hotels = [],
  cultureRegions = [],
  discountPercent = 0,
  sponsoredCampaigns = [],
}: {
  provinces?: HeroProvinceGroup[];
  places?: Place[];
  tours?: CatalogItem[];
  hotels?: CatalogItem[];
  cultureRegions?: HeroCultureRegionInput[];
  discountPercent?: number;
  sponsoredCampaigns?: PublicSponsoredCampaign[];
}): HeroDestination[] {
  const flatPlaces: Place[] = places.length
    ? places
    : provinces.flatMap((group) => group.places || []);

  if (!flatPlaces.length && !provinces.length) {
    return buildFallbackHeroDestinations(discountPercent);
  }

  const usedPlaceIds = new Set<number>();

  // 1. Hydrate core editorial stages first with live DB place data & admin overrides
  const hydratedCore: HeroDestination[] = TRIP.destinations.map((preset, index) => {
    const matchedPlaces = flatPlaces.filter((p) =>
      placeMatchesDestination(p, preset),
    );
    matchedPlaces.forEach((p) => {
      if (p.id != null) usedPlaceIds.add(p.id);
    });

    const leadPlace = matchedPlaces.find((p) => !p.landmarkCode) || matchedPlaces[0];
    const orderFromDb = matchedPlaces
      .map((p) => p.heroOrder)
      .find((v): v is number => typeof v === "number" && Number.isFinite(v));

    const landmarks: HeroLandmarkItem[] = preset.landmarks.map((lm) => {
      const lmNorm = normalizeHeroText(lm.name);
      const lmIdNorm = normalizeHeroText(lm.id);
      const keyNorm = normalizeHeroText(preset.key);
      const provNorm = normalizeHeroText(preset.province);
      const dbMatch =
        matchedPlaces.find((p) => {
          const pNorm = normalizeHeroText(p.name);
          const pCode = normalizeHeroText(p.landmarkCode);
          return pNorm === lmNorm || (lmIdNorm && pCode.includes(lmIdNorm));
        }) ||
        matchedPlaces.find((p) => {
          const pNorm = normalizeHeroText(p.name);
          if (!pNorm || pNorm === keyNorm || pNorm === provNorm) return false;
          return pNorm.includes(lmNorm) || lmNorm.includes(pNorm);
        });
      return {
        ...lm,
        placeId: dbMatch?.id ?? (lm as HeroLandmarkItem).placeId ?? leadPlace?.id,
        landmarkCode: dbMatch?.landmarkCode ?? null,
        latitude: dbMatch?.latitude ?? leadPlace?.latitude ?? (lm as HeroLandmarkItem).latitude ?? null,
        longitude: dbMatch?.longitude ?? leadPlace?.longitude ?? (lm as HeroLandmarkItem).longitude ?? null,
        name: dbMatch && !dbMatch.landmarkCode
          ? dbMatch.name
          : lm.name,
        img: preferLocalAsset(dbMatch?.imageUrl, lm.img),
        desc: dbMatch?.description ? dbMatch.description : lm.desc,
      };
    });

    // Include any newly added DB places for this core destination if not already matched
    matchedPlaces.forEach((p) => {
      const alreadyIncluded = landmarks.some(
        (lm) => lm.placeId === p.id || normalizeHeroText(lm.name) === normalizeHeroText(p.name),
      );
      if (!alreadyIncluded && landmarks.length < 4 && p.imageUrl) {
        landmarks.push({
          id: slugifyHero(p.landmarkCode || p.name),
          placeId: p.id,
          landmarkCode: p.landmarkCode,
          latitude: p.latitude ?? null,
          longitude: p.longitude ?? null,
          name: p.name,
          img: placePhoto(p, preset.bg),
          short: (p.description || "").slice(0, 92) || `Khám phá ${p.name}`,
          desc: p.description || `Điểm đến nổi bật tại ${preset.key}.`,
          history: p.description || `Điểm di sản được cập nhật trong danh mục TravelAI.`,
          hours: "07:00 – 18:00 hằng ngày",
          price: "Theo bảng giá điểm tham quan",
          address: p.province ? `${p.name}, ${p.province}` : p.name,
          mapUrl: `https://maps.google.com/?q=${encodeURIComponent(p.name)}`,
        });
      }
    });

    const destTours = toServiceDeals(tours, "TOUR", preset, discountPercent);
    const destHotels = toServiceDeals(hotels, "HOTEL", preset, discountPercent);

    const isCatalogLandmarkLead = Boolean(
      leadPlace?.landmarkCode ||
        (leadPlace?.imageUrl && preset.landmarks.some((lm) => lm.img === leadPlace.imageUrl)),
    );

    return {
      ...preset,
      ink: "#F8FAFC",
      accent: heroAccent(leadPlace?.heroAccent || preset.accent),
      line: leadPlace?.heroTagline || preset.line,
      bg: preferLocalAsset(
        !isCatalogLandmarkLead && leadPlace?.imageUrl
          ? leadPlace.imageUrl
          : "",
        preset.bg,
      ),
      heroOrder: orderFromDb ?? index + 1,
      leadPlaceId: leadPlace?.id,
      landmarks,
      dishes: buildDishesForDestination(preset.province, preset.key, preset.dishes, cultureRegions),
      tours: destTours,
      hotels: destHotels,
      sponsoredCampaign: null,
    };
  });

  // 2. Append any extra Admin-added places / new provinces so admin edits appear in Hero automatically
  const extraByProvince = new Map<string, Place[]>();
  flatPlaces.forEach((p) => {
    if (p.id != null && usedPlaceIds.has(p.id)) return;
    if (!p.imageUrl && typeof p.heroOrder !== "number") return;
    const provKey = p.province?.trim() || p.name.trim();
    const list = extraByProvince.get(provKey) || [];
    list.push(p);
    extraByProvince.set(provKey, list);
  });

  let extraOffset = hydratedCore.length;
  const dynamicStages: HeroDestination[] = [];
  extraByProvince.forEach((groupPlaces, provName) => {
    const hasHeroExplicit = groupPlaces.some((p) => typeof p.heroOrder === "number");
    // Only surface extra provinces if Admin assigned a heroOrder (keeps curated 3-stage pacing clean unless Admin adds a new hero destination)
    if (!hasHeroExplicit) return;
    extraOffset += 1;
    const lead = groupPlaces[0];
    const slug = slugifyHero(provName);
    const dynamicLandmarks: HeroLandmarkItem[] = groupPlaces.slice(0, 3).map((p) => ({
      id: slugifyHero(p.landmarkCode || p.name),
      placeId: p.id,
      landmarkCode: p.landmarkCode,
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      name: p.name,
      img: p.imageUrl || "/images/landmarks/ho_hoan_kiem.jpg",
      short: (p.description || "").slice(0, 96) || `Trải nghiệm đặc sắc tại ${p.name}`,
      desc: p.description || `Điểm đến được biên tập trên TravelAI.`,
      history: p.description || `Điểm tham quan nổi bật của ${provName}.`,
      hours: "07:00 – 18:00 hằng ngày",
      price: "Theo bảng giá niêm yết",
      address: `${p.name}, ${provName}`,
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(p.name)}`,
    }));

    const stageMeta = { province: provName, key: provName, tourQuery: provName };
    dynamicStages.push({
      slug,
      tourQuery: provName,
      province: provName,
      key: provName,
      region: `Hành trình bản địa · ${provName}`,
      bg: lead.imageUrl || "/images/landmarks/ho_hoan_kiem.jpg",
      line: lead.heroTagline || lead.description || `Khám phá vẻ đẹp văn hóa và thiên nhiên tại ${provName}.`,
      ink: "#F8FAFC",
      accent: heroAccent(lead.heroAccent || defaultHeroAccent(extraOffset)),
      dark: true,
      heroOrder: lead.heroOrder ?? 100 + extraOffset,
      leadPlaceId: lead.id,
      landmarks: dynamicLandmarks,
      dishes: buildDishesForDestination(provName, provName, undefined, cultureRegions),
      tours: toServiceDeals(tours, "TOUR", stageMeta, discountPercent),
      hotels: toServiceDeals(hotels, "HOTEL", stageMeta, discountPercent),
      sponsoredCampaign: null,
    });
  });

  const combined = [...hydratedCore, ...dynamicStages].sort(
    (a, b) => (a.heroOrder ?? 999) - (b.heroOrder ?? 999),
  );

  // 3. Inject at most ONE subtle sponsored frame per matching destination
  return combined.map((dest) => {
    const match = sponsoredCampaigns.find(
      (c) =>
        (!c.targetProvince ||
          itemMatchesProvince({ province: c.targetProvince, location: c.targetProvince }, dest)) &&
        Boolean(c.targetImage || dest.bg),
    );
    if (!match) return dest;
    const nextLandmarks = [...dest.landmarks];
    const sponsoredLandmark: HeroLandmarkItem = {
      id: `sponsored-${match.id}`,
      name: match.targetName || match.headline,
      img: match.targetImage || dest.bg,
      short: match.headline,
      desc: `Gợi ý nổi bật tại ${dest.key} dành cho chuyến đi của bạn.`,
      history: `Đối tác dịch vụ được xác thực trên TravelAI (${match.targetKind === "HOTEL" ? "Lưu trú" : "Tour"}).`,
      hours: "Đặt chỗ linh hoạt trực tuyến",
      price:
        typeof match.targetPrice === "number"
          ? `${calcMemberPrice(match.targetPrice, discountPercent).toLocaleString("vi-VN")}₫`
          : "Xem ưu đãi chi tiết",
      address: match.targetLocation || dest.province,
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(match.targetName || dest.key)}`,
      isSponsored: true,
      sponsoredBadge: match.sponsoredLabel || "Tài trợ",
      campaignId: match.id,
      targetKind: match.targetKind,
      targetId: match.targetId,
    };
    if (nextLandmarks.length >= 4) {
      nextLandmarks.splice(3, nextLandmarks.length - 3, sponsoredLandmark);
    } else {
      nextLandmarks.push(sponsoredLandmark);
    }
    return {
      ...dest,
      sponsoredCampaign: match,
      landmarks: nextLandmarks,
    };
  });
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = HERO_API_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadSyncedHeroDestinations({
  apiBase,
  cultureRegions = [],
  discountPercent = 0,
  forceRefresh = false,
  timeoutMs = HERO_API_TIMEOUT_MS,
}: {
  apiBase: string;
  cultureRegions?: HeroCultureRegionInput[];
  discountPercent?: number;
  forceRefresh?: boolean;
  timeoutMs?: number;
}): Promise<HeroSyncResult> {
  const storage = getStorage();
  if (!forceRefresh && storage) {
    try {
      const raw = storage.getItem(HERO_API_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          provinces: HeroProvinceGroup[];
          places: Place[];
          tours: CatalogItem[];
          hotels: CatalogItem[];
          sponsoredCampaigns: PublicSponsoredCampaign[];
          cachedAt: number;
        };
        if (parsed && Date.now() - parsed.cachedAt < 5 * 60 * 1000) {
          return {
            destinations: buildHeroDestinationsFromApi({
              ...parsed,
              cultureRegions,
              discountPercent,
            }),
            source: "api",
            cachedAt: parsed.cachedAt,
          };
        }
      }
    } catch {
      // ignore invalid cache
    }
  }

  try {
    const [provinces, tours, hotels, sponsoredCampaigns] = await Promise.all([
      fetchJsonWithTimeout<HeroProvinceGroup[]>(`${apiBase}/places/provinces`, timeoutMs),
      fetchJsonWithTimeout<CatalogItem[]>(`${apiBase}/tours`, timeoutMs).catch(() => [] as CatalogItem[]),
      fetchJsonWithTimeout<CatalogItem[]>(`${apiBase}/hotels`, timeoutMs).catch(() => [] as CatalogItem[]),
      fetchJsonWithTimeout<PublicSponsoredCampaign[]>(
        `${apiBase}/monetization/sponsored?placement=HOME_FEED`,
        timeoutMs,
      ).catch(() => [] as PublicSponsoredCampaign[]),
    ]);

    const places = provinces.flatMap((group) => group.places || []);
    const cachedAt = Date.now();
    if (storage) {
      try {
        storage.setItem(
          HERO_API_CACHE_KEY,
          JSON.stringify({ provinces, places, tours, hotels, sponsoredCampaigns, cachedAt }),
        );
      } catch {
        // ignore storage quota errors
      }
    }

    return {
      destinations: buildHeroDestinationsFromApi({
        provinces,
        places,
        tours,
        hotels,
        cultureRegions,
        discountPercent,
        sponsoredCampaigns,
      }),
      source: "api",
      cachedAt,
    };
  } catch {
    return {
      destinations: buildFallbackHeroDestinations(discountPercent),
      source: "fallback",
      cachedAt: Date.now(),
    };
  }
}

export function resolveHeroDeepLink(
  searchOrParams: string | { dest?: string; spot?: string } | null | undefined,
  destinations: HeroDestination[],
): { destIndex: number; kind?: "landmark" | "dish"; itemIndex?: number } | null {
  if (!destinations.length || !searchOrParams) return null;

  let destParam = "";
  let spotParam = "";

  if (typeof searchOrParams === "string") {
    const clean = searchOrParams.startsWith("?") ? searchOrParams.slice(1) : searchOrParams;
    const usp = new URLSearchParams(clean);
    destParam = (usp.get("dest") || "").trim();
    spotParam = (usp.get("spot") || "").trim();
  } else {
    destParam = (searchOrParams.dest || "").trim();
    spotParam = (searchOrParams.spot || "").trim();
  }

  if (!destParam && !spotParam) return null;

  let destIndex = -1;
  if (destParam) {
    const normDest = slugifyHero(destParam);
    destIndex = destinations.findIndex(
      (d) =>
        d.slug === destParam.toLowerCase() ||
        slugifyHero(d.slug) === normDest ||
        slugifyHero(d.key) === normDest ||
        slugifyHero(d.province) === normDest,
    );
  }

  if (spotParam) {
    const normSpot = slugifyHero(spotParam);
    const searchOrder =
      destIndex >= 0
        ? [destIndex]
        : destinations.map((_, i) => i);

    for (const dIdx of searchOrder) {
      const dest = destinations[dIdx];
      const lmIdx = dest.landmarks.findIndex(
        (lm) =>
          lm.id === spotParam.toLowerCase() ||
          slugifyHero(lm.id) === normSpot ||
          slugifyHero(lm.name).includes(normSpot),
      );
      if (lmIdx >= 0) {
        return { destIndex: dIdx, kind: "landmark", itemIndex: lmIdx };
      }
      const dishIdx = dest.dishes.findIndex(
        (ds) =>
          ds.id === spotParam.toLowerCase() ||
          slugifyHero(ds.id) === normSpot ||
          slugifyHero(ds.name).includes(normSpot),
      );
      if (dishIdx >= 0) {
        return { destIndex: dIdx, kind: "dish", itemIndex: dishIdx };
      }
    }
  }

  return destIndex >= 0 ? { destIndex } : null;
}

export function buildHeroActionRoute(action: {
  type:
    | "map"
    | "itinerary"
    | "ai-heritage"
    | "tours"
    | "hotels"
    | "subscriptions"
    | "my-trips"
    | "sponsored";
  dest?: string;
  destName?: string;
  province?: string;
  query?: string;
  itemName?: string;
  placeId?: number;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string;
  campaignId?: string;
  targetKind?: "TOUR" | "HOTEL";
  targetId?: number;
}): { pathname: string; params?: Record<string, string>; externalUrl?: string } {
  switch (action.type) {
    case "map": {
      if (
        typeof action.latitude === "number" &&
        typeof action.longitude === "number" &&
        Number.isFinite(action.latitude) &&
        Number.isFinite(action.longitude)
      ) {
        return {
          pathname: "/explore",
          externalUrl: `https://www.google.com/maps/search/?api=1&query=${action.latitude},${action.longitude}`,
        };
      }
      const queryText = [action.itemName, action.destName, action.province]
        .filter((s, idx, arr) => Boolean(s) && arr.indexOf(s) === idx)
        .join(", ");
      const externalUrl = queryText
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryText)}`
        : action.mapUrl || "https://www.google.com/maps";
      if (action.placeId) {
        return {
          pathname: `/destination/${action.placeId}`,
          params: {
            ...(action.dest ? { dest: action.dest } : {}),
            ...(action.itemName ? { spot: slugifyHero(action.itemName) } : {}),
          },
          externalUrl,
        };
      }
      return {
        pathname: "/explore",
        params: { q: action.itemName || action.destName || action.province || "" },
        externalUrl,
      };
    }
    case "itinerary":
      return {
        pathname: "/ai-chat",
        params: {
          dest: action.dest || "",
          ...(action.province ? { province: action.province } : {}),
        },
      };
    case "ai-heritage":
      return {
        pathname: "/ai-chat",
        params: {
          dest: action.dest || "",
          ...(action.province ? { province: action.province } : {}),
          prompt: `Giới thiệu chi tiết lịch sử, kiến trúc và kinh nghiệm tham quan ${action.itemName || action.destName || ""} (${action.province || action.destName || "Việt Nam"}).`,
        },
      };
    case "tours":
      return {
        pathname: "/booking/tours",
        params: {
          ...(action.dest ? { dest: action.dest } : {}),
          ...(action.query || action.province ? { q: action.query || action.province || "" } : {}),
        },
      };
    case "hotels":
      return {
        pathname: "/booking/hotels",
        params: {
          ...(action.dest ? { dest: action.dest } : {}),
          ...(action.query || action.province ? { q: action.query || action.province || "" } : {}),
        },
      };
    case "subscriptions":
      return { pathname: "/subscriptions" };
    case "my-trips":
      return { pathname: "/profile" };
    case "sponsored":
      if (action.targetId) {
        return {
          pathname:
            action.targetKind === "HOTEL"
              ? `/booking/hotels/${action.targetId}`
              : `/booking/tours/${action.targetId}`,
        };
      }
      return { pathname: "/explore" };
  }
}

export function checkHeroAiQuota(aiQuota?: AiQuotaStatus | null): {
  allowed: boolean;
  message: string | null;
} {
  if (!aiQuota) return { allowed: true, message: null };
  if (aiQuota.unlimited) return { allowed: true, message: null };
  if (aiQuota.remaining !== null && aiQuota.remaining <= 0) {
    return { allowed: false, message: HERO_QUOTA_EXHAUSTED_MESSAGE };
  }
  if (aiQuota.remaining !== null && aiQuota.dailyLimit !== null) {
    return {
      allowed: true,
      message: `Còn ${aiQuota.remaining}/${aiQuota.dailyLimit} lượt AI miễn phí hôm nay.`,
    };
  }
  return { allowed: true, message: null };
}

export interface HeroDestinationWorldInput {
  id: string;
  name: string;
  province: string;
  editorialHeadline: string;
  shortHook: string;
  story: string;
  accentColor: string;
  heroDesktopUrl: string;
  mapsDestination: string;
  placeKeywords: string[];
  dishes: {
    id: string;
    name: string;
    tagline: string;
    locationLabel: string;
    description: string;
    flavorCharacteristics: string;
    mapsQuery: string;
    imageUrl: string;
  }[];
  cultureItems: {
    id: string;
    title: string;
    associatedDestination: string;
    description: string;
    culturalSignificance: string;
    mapsQuery: string;
    imageUrl: string;
  }[];
}

export function readCachedHeroDestinationsSync({
  cultureRegions = [],
  discountPercent = 0,
}: {
  cultureRegions?: HeroCultureRegionInput[];
  discountPercent?: number;
} = {}): HeroDestination[] | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(HERO_API_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      provinces: HeroProvinceGroup[];
      places: Place[];
      tours: CatalogItem[];
      hotels: CatalogItem[];
      sponsoredCampaigns: PublicSponsoredCampaign[];
      cachedAt: number;
    };
    if (parsed && Date.now() - parsed.cachedAt < 5 * 60 * 1000) {
      return buildHeroDestinationsFromApi({
        ...parsed,
        cultureRegions,
        discountPercent,
      });
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export async function loadHeroSponsoredCampaigns(
  apiBase: string,
  placement: "HOME_FEED" | "DESTINATION" = "HOME_FEED",
  province?: string,
): Promise<PublicSponsoredCampaign[]> {
  try {
    const qs = new URLSearchParams({ placement });
    if (province) qs.set("province", province);
    return await fetchJsonWithTimeout<PublicSponsoredCampaign[]>(
      `${apiBase}/monetization/sponsored?${qs.toString()}`,
      HERO_API_TIMEOUT_MS,
    );
  } catch {
    return [];
  }
}

export function applySponsoredToDestinations(
  destinations: HeroDestination[],
  sponsoredCampaigns: PublicSponsoredCampaign[],
  discountPercent = 0,
): HeroDestination[] {
  if (!sponsoredCampaigns.length) return destinations;
  return destinations.map((dest) => {
    const cleanLandmarks = dest.landmarks.filter((lm) => !lm.isSponsored);
    const match = sponsoredCampaigns.find(
      (c) =>
        (!c.targetProvince ||
          itemMatchesProvince({ province: c.targetProvince, location: c.targetProvince }, dest)) &&
        Boolean(c.targetImage || dest.bg),
    );
    if (!match) return { ...dest, landmarks: cleanLandmarks, sponsoredCampaign: null };

    const sponsoredLandmark: HeroLandmarkItem = {
      id: `sponsored-${match.id}`,
      name: match.targetName || match.headline,
      img: match.targetImage || dest.bg,
      short: match.headline,
      desc: `Gợi ý nổi bật tại ${dest.key} dành cho chuyến đi của bạn.`,
      history: `Đối tác dịch vụ được xác thực trên TravelAI (${match.targetKind === "HOTEL" ? "Lưu trú" : "Tour"}).`,
      hours: "Đặt chỗ linh hoạt trực tuyến",
      price:
        typeof match.targetPrice === "number"
          ? `${calcMemberPrice(match.targetPrice, discountPercent).toLocaleString("vi-VN")}₫`
          : "Xem ưu đãi chi tiết",
      address: match.targetLocation || dest.province,
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(match.targetName || dest.key)}`,
      isSponsored: true,
      sponsoredBadge: match.sponsoredLabel || "Tài trợ",
      campaignId: match.id,
      targetKind: match.targetKind,
      targetId: match.targetId,
    };

    const nextLandmarks = [...cleanLandmarks];
    if (nextLandmarks.length >= 4) {
      nextLandmarks.splice(3, nextLandmarks.length - 3, sponsoredLandmark);
    } else {
      nextLandmarks.push(sponsoredLandmark);
    }
    return {
      ...dest,
      sponsoredCampaign: match,
      landmarks: nextLandmarks,
    };
  });
}

/**
 * The catalogue place behind /destination/<key>: an id, code or name. A province name opens its first place,
 * except for a curated destination: /destination/hue is Huế itself, not whichever Huế landmark comes first.
 */
export function findDestinationPlace(places: Place[], key: string, worlds: { id: string }[] = []): Place | null {
  const slug = slugifyHero(key);
  return (
    places.find(
      (p) => String(p.id) === key || slugifyHero(p.landmarkCode || "") === slug || slugifyHero(p.name) === slug,
    ) ||
    (worlds.some((w) => slugifyHero(w.id) === slug) ? undefined : places.find((p) => slugifyHero(p.province || "") === slug)) ||
    null
  );
}

export function buildSingleDestinationModel({
  idOrSlug,
  place,
  allPlaces = [],
  tours = [],
  hotels = [],
  worlds = [],
  cultureRegions = [],
  discountPercent = 0,
  sponsoredCampaigns = [],
}: {
  idOrSlug?: string | null;
  place?: Place | null;
  allPlaces?: Place[];
  tours?: CatalogItem[];
  hotels?: CatalogItem[];
  worlds?: HeroDestinationWorldInput[];
  cultureRegions?: HeroCultureRegionInput[];
  discountPercent?: number;
  sponsoredCampaigns?: PublicSponsoredCampaign[];
}): HeroDestination {
  const keyText = normalizeHeroText(`${idOrSlug || ""} ${place?.name || ""} ${place?.province || ""}`);

  const worldFor = (text: string) =>
    worlds.find(
      (w) =>
        text.includes(normalizeHeroText(w.name)) ||
        text.includes(normalizeHeroText(w.province)) ||
        w.placeKeywords.some((kw) => text.includes(normalizeHeroText(kw))),
    ) || null;
  const matchedWorld = worlds.find((w) => slugifyHero(w.id) === slugifyHero(idOrSlug)) || worldFor(keyText);

  // Hội An and Đà Nẵng share a province, so the province alone must not pick the curated set.
  const matchedPreset =
    TRIP.destinations.find((d) => d.slug === (matchedWorld?.id || slugifyHero(idOrSlug))) ||
    (matchedWorld ? undefined : TRIP.destinations.find((d) => keyText.includes(normalizeHeroText(d.key)))) ||
    null;

  const displayName = place?.name || matchedWorld?.name || matchedPreset?.key || String(idOrSlug || "Điểm đến");
  const province = place?.province || matchedWorld?.province || matchedPreset?.province || displayName;
  const slug = matchedWorld?.id || matchedPreset?.slug || slugifyHero(place?.name || idOrSlug || province);

  const stageMeta = { province, key: displayName, tourQuery: matchedWorld?.name || displayName };

  const nearby = allPlaces.filter(
    (p) =>
      p.id !== place?.id &&
      (matchedWorld
        ? worldFor(normalizeHeroText(`${p.name} ${p.province || ""}`)) === matchedWorld
        : itemMatchesProvince({ province: p.province, name: p.name }, stageMeta)),
  );

  // The page's own place first, then the curated landmarks, other catalogue places and culture (at most 4).
  const landmarks: HeroLandmarkItem[] = [];
  const catalogNames = new Set<string>();
  const addLandmark = (item: HeroLandmarkItem) => {
    if (landmarks.length >= 4) return;
    // Two catalogue places are never merged by a similar name: "Chợ Sa Pa" is not "Sa Pa".
    const repeated = landmarks.some(
      (l) => l.img === item.img || (!(catalogNames.has(l.name) && catalogNames.has(item.name)) && isSameLandmark(l.name, item.name)),
    );
    if (!repeated) landmarks.push(item);
  };
  const addPlace = (p: Place) => {
    catalogNames.add(p.name);
    addLandmark({
      id: slugifyHero(p.landmarkCode || p.name),
      placeId: p.id,
      landmarkCode: p.landmarkCode,
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      name: p.name,
      img: placePhoto(p, matchedWorld?.heroDesktopUrl || matchedPreset?.bg || ""),
      short: (p.description || "").slice(0, 96) || `Thắng cảnh nổi bật tại ${province}.`,
      desc: p.description || `Điểm đến tiêu biểu tại ${province}.`,
      history: p.description || `Di tích và cảnh quan đặc trưng của ${province}.`,
      hours: "07:00 – 18:00 hằng ngày",
      price: "Theo bảng giá niêm yết",
      address: p.province ? `${p.name}, ${p.province}` : p.name,
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(p.name)}`,
    });
  };

  if (place) addPlace(place);
  for (const lm of matchedPreset?.landmarks || []) {
    const lmIdNorm = normalizeHeroText(lm.id);
    const dbMatch = nearby.find(
      (p) => isSameLandmark(p.name, lm.name) || (lmIdNorm && normalizeHeroText(p.landmarkCode).includes(lmIdNorm)),
    );
    addLandmark({
      ...lm,
      placeId: dbMatch?.id ?? (lm as HeroLandmarkItem).placeId ?? place?.id,
      landmarkCode: dbMatch?.landmarkCode ?? null,
      latitude: dbMatch?.latitude ?? place?.latitude ?? (lm as HeroLandmarkItem).latitude ?? null,
      longitude: dbMatch?.longitude ?? place?.longitude ?? (lm as HeroLandmarkItem).longitude ?? null,
      img: preferLocalAsset(dbMatch?.imageUrl, lm.img),
      desc: dbMatch?.description || lm.desc,
    });
  }
  nearby.filter((p) => placePhoto(p, "")).forEach(addPlace);
  for (const ci of matchedWorld?.cultureItems || []) {
    // "Chợ Bến Thành & Nhà thờ Đức Bà" adds nothing once both have their own card.
    if (ci.title.split(" & ").every((part) => landmarks.some((l) => isSameLandmark(l.name, part)))) continue;
    addLandmark({
      id: ci.id,
      placeId: place?.id,
      name: ci.title,
      img: ci.imageUrl,
      short: ci.associatedDestination,
      desc: ci.description,
      history: ci.culturalSignificance,
      hours: "Tham quan hằng ngày",
      price: "Theo địa điểm",
      address: `${ci.associatedDestination}, ${province}`,
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(ci.mapsQuery)}`,
    });
  }

  // Build dishes: strictly from world dishes or matched culture regions (leave empty if genuinely missing!)
  const dishes: HeroDishItem[] = [];
  if (matchedWorld?.dishes?.length) {
    matchedWorld.dishes.slice(0, 4).forEach((d) => {
      dishes.push({
        id: d.id,
        name: d.name,
        img: d.imageUrl,
        short: d.tagline,
        desc: d.description,
        taste: d.flavorCharacteristics,
        price: "Đặc sản địa phương",
        whereToEat: d.locationLabel,
        mapUrl: `https://maps.google.com/?q=${encodeURIComponent(d.mapsQuery)}`,
      });
    });
  } else if (matchedPreset?.dishes?.length) {
    matchedPreset.dishes.slice(0, 4).forEach((d) => dishes.push({ ...d }));
  } else {
    const matchedReg = cultureRegions.find((r) => {
      const rn = normalizeHeroText(r.name);
      return keyText.includes(rn) || normalizeHeroText(province).includes(rn);
    });
    matchedReg?.dishes.slice(0, 4).forEach((d) => {
      dishes.push({
        id: d.id,
        name: d.name,
        img: d.imageUrl,
        short: d.tagline,
        desc: d.story,
        taste: d.tagline,
        price: "Đặc sản địa phương",
        whereToEat: d.enjoyArea,
        mapUrl: `https://maps.google.com/?q=${encodeURIComponent(d.mapsQuery)}`,
      });
    });
  }

  const baseDest: HeroDestination = {
    slug,
    tourQuery: matchedWorld?.name || matchedPreset?.tourQuery || province,
    province,
    key: displayName,
    region: matchedWorld?.editorialHeadline || matchedPreset?.region || `${province} · Việt Nam`,
    bg: placePhoto(
      place || {},
      matchedWorld?.heroDesktopUrl || matchedPreset?.bg || "/images/hero-journey/HoiAn/mainHoiAn.jpg",
    ),
    line:
      place?.heroTagline ||
      matchedWorld?.shortHook ||
      matchedPreset?.line ||
      place?.description ||
      `Hành trình khám phá ${displayName}, ${province}.`,
    ink: "#FFF6E6",
    accent: place?.heroAccent
      ? heroAccent(place.heroAccent)
      : heroAccent(matchedWorld?.accentColor || matchedPreset?.accent, ON_PHOTO),
    dark: true,
    heroOrder: place?.heroOrder ?? 1,
    leadPlaceId: place?.id,
    landmarks,
    dishes,
    tours: toServiceDeals(tours, "TOUR", stageMeta, discountPercent),
    hotels: toServiceDeals(hotels, "HOTEL", stageMeta, discountPercent),
    sponsoredCampaign: null,
  };

  return applySponsoredToDestinations([baseDest], sponsoredCampaigns, discountPercent)[0];
}

