import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { TRIP } from "../src/hero-journey/data.js";
import {
  registerHomepageScrollHandler,
  scrollToHomepageSection,
  setHeroOverlayActive,
} from "../src/hero-journey/hero-nav-state.ts";
import {
  HERO_API_CACHE_KEY,
  HERO_QUOTA_EXHAUSTED_MESSAGE,
  buildHeroActionRoute,
  buildHeroDestinationsFromApi,
  buildSingleDestinationModel,
  checkHeroAiQuota,
  loadSyncedHeroDestinations,
  resolveHeroDeepLink,
} from "../src/services/hero-sync.ts";
import { resolveResponsiveAsset } from "../src/hero-journey/images.js";
import { createFpsMonitor, resolveInitialQualityProfile } from "../src/hero-journey/quality.js";
import { DESTINATION_WORLDS } from "../src/services/vietnam-destination-worlds.ts";
import { TASTE_OF_VIETNAM_REGIONS } from "../src/services/vietnam-culture-food.ts";

const PUBLIC_DIR = path.resolve(import.meta.dirname, "../public");

test("Hero Journey TRIP module defines Hội An first and reuses verified public assets", () => {
  assert.ok(Array.isArray(TRIP.destinations));
  assert.equal(TRIP.destinations.length, 3);
  assert.equal(TRIP.destinations[0].slug, "hoi-an");
  assert.equal(TRIP.destinations[0].key, "Hội An");

  for (const dest of TRIP.destinations) {
    assert.ok(dest.slug && dest.key && dest.line && dest.ink && dest.accent);
    const bgFile = path.join(PUBLIC_DIR, dest.bg.replace(/^\//, ""));
    assert.ok(fs.existsSync(bgFile), `Missing background asset: ${dest.bg}`);

    assert.ok(dest.landmarks.length >= 2 && dest.landmarks.length <= 4);
    for (const lm of dest.landmarks) {
      assert.ok(lm.id && lm.name && lm.short && lm.desc && lm.history && lm.mapUrl);
      const lmFile = path.join(PUBLIC_DIR, lm.img.replace(/^\//, ""));
      assert.ok(fs.existsSync(lmFile), `Missing landmark asset: ${lm.img}`);
    }

    assert.ok(dest.dishes.length >= 2 && dest.dishes.length <= 4);
    for (const ds of dest.dishes) {
      assert.ok(ds.id && ds.name && ds.short && ds.desc && ds.taste && ds.whereToEat && ds.mapUrl);
      const dsFile = path.join(PUBLIC_DIR, ds.img.replace(/^\//, ""));
      assert.ok(fs.existsSync(dsFile), `Missing dish asset: ${ds.img}`);
    }
  }
});

test("hero-nav-state coordinates homepage anchor scrolling and overlay reset", () => {
  let lastTarget = null;
  assert.equal(scrollToHomepageSection("top"), false);

  registerHomepageScrollHandler((id) => {
    lastTarget = id;
  });
  assert.equal(scrollToHomepageSection("hj-main-content"), true);
  assert.equal(lastTarget, "hj-main-content");

  setHeroOverlayActive(true);
  setHeroOverlayActive(false);
  registerHomepageScrollHandler(null);
  assert.equal(scrollToHomepageSection("top"), false);
});

test("buildHeroDestinationsFromApi maps places, tours/hotels member discounts, admin additions, and one sponsored frame", () => {
  const destinations = buildHeroDestinationsFromApi({
    places: [
      {
        id: 101,
        name: "Chùa Cầu (Cầu Nhật Bản)",
        landmarkCode: "chua_cau_hoi_an",
        province: "Đà Nẵng",
        description: "Mô tả cập nhật từ Admin cho Chùa Cầu",
        heroOrder: 1,
        heroTagline: "Phố cổ lên đèn từ API",
        heroAccent: "#F2B863",
      },
      {
        id: 555,
        name: "Tràng An",
        province: "Ninh Bình",
        description: "Quần thể danh thắng Tràng An tuyệt đẹp",
        imageUrl: "/images/landmarks/ho_hoan_kiem.jpg",
        heroOrder: 4,
        heroAccent: "#38BDF8",
      },
    ],
    tours: [
      {
        id: 11,
        name: "Tour Hội An Đêm Hoa Đăng",
        location: "Hội An, Quảng Nam",
        province: "Đà Nẵng",
        price: 1_000_000,
        rating: 4.9,
        status: "active",
      },
    ],
    hotels: [
      {
        id: 21,
        name: "Hội An Historic Hotel",
        location: "Hội An, Quảng Nam",
        province: "Đà Nẵng",
        price: 2_000_000,
        rating: 4.8,
        status: "active",
      },
    ],
    discountPercent: 10,
    sponsoredCampaigns: [
      {
        id: "camp-1",
        packageCode: "FEATURED_HERO",
        packageName: "Nổi bật",
        targetKind: "TOUR",
        targetId: 99,
        targetName: "Du thuyền Sông Hoài VIP",
        targetLocation: "Hội An",
        targetProvince: "Đà Nẵng",
        targetPrice: 500_000,
        targetImage: "/images/immersive/destinations/hoi-an-hero-desktop.webp",
        headline: "Ưu đãi đêm hoa đăng",
        sponsoredLabel: "Tài trợ",
      },
    ],
  });

  // Neutral fallback ink + backend tagline & member -10% pricing
  const hoiAn = destinations.find((d) => d.slug === "hoi-an");
  assert.ok(hoiAn);
  assert.equal(hoiAn.ink, "#F8FAFC");
  assert.equal(hoiAn.line, "Phố cổ lên đèn từ API");
  assert.equal(hoiAn.tours[0].memberPrice, 900_000);
  assert.equal(hoiAn.hotels[0].memberPrice, 1_800_000);
  assert.equal(hoiAn.landmarks.filter((lm) => lm.isSponsored).length, 1);
  assert.equal(hoiAn.landmarks[0].placeId, 101);

  // Admin-added stage automatically appears sorted by heroOrder
  const ninhBinh = destinations.find((d) => d.slug === "ninh-binh");
  assert.ok(ninhBinh);
  assert.equal(ninhBinh.heroOrder, 4);
  assert.equal(ninhBinh.accent, "#38BDF8");
});

test("loadSyncedHeroDestinations falls back to data.js on offline error or timeout >2s and uses cache", async () => {
  const store = new Map();
  const prevWindow = globalThis.window;
  const prevFetch = globalThis.fetch;

  globalThis.window = {
    sessionStorage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };

  try {
    // 1. Offline network failure -> fallback immediately
    globalThis.fetch = async () => {
      throw new Error("Network down");
    };
    const offline = await loadSyncedHeroDestinations({
      apiBase: "http://127.0.0.1:8080/api",
      forceRefresh: true,
    });
    assert.equal(offline.source, "fallback");
    assert.equal(offline.destinations.length, TRIP.destinations.length);

    // 2. Slow API exceeding short timeout -> aborts and falls back cleanly
    globalThis.fetch = (_url, opts) =>
      new Promise((_resolve, reject) => {
        opts?.signal?.addEventListener("abort", () => {
          reject(new Error("Aborted"));
        });
      });
    const slow = await loadSyncedHeroDestinations({
      apiBase: "http://127.0.0.1:8080/api",
      forceRefresh: true,
      timeoutMs: 30,
    });
    assert.equal(slow.source, "fallback");

    // 3. Working API populates sessionStorage cache; subsequent call doesn't re-fetch
    let fetchCount = 0;
    globalThis.fetch = async (url) => {
      fetchCount += 1;
      const u = String(url);
      if (u.includes("/places/provinces")) {
        return {
          ok: true,
          json: async () => [
            {
              province: "Đà Nẵng",
              places: [{ id: 7, name: "Chùa Cầu", province: "Đà Nẵng", description: "Cached OK" }],
            },
          ],
        };
      }
      return { ok: true, json: async () => [] };
    };
    const live = await loadSyncedHeroDestinations({ apiBase: "http://127.0.0.1:8080/api" });
    assert.equal(live.source, "api");
    assert.ok(store.has(HERO_API_CACHE_KEY));
    const countAfterFirst = fetchCount;

    const cached = await loadSyncedHeroDestinations({
      apiBase: "http://127.0.0.1:8080/api",
      discountPercent: 5,
    });
    assert.equal(cached.source, "api");
    assert.equal(fetchCount, countAfterFirst);
  } finally {
    globalThis.window = prevWindow;
    globalThis.fetch = prevFetch;
  }
});

test("resolveHeroDeepLink, buildHeroActionRoute, and checkHeroAiQuota sync routes & user quota", () => {
  const destinations = buildHeroDestinationsFromApi({
    places: [{ id: 14, name: "Chùa Cầu (Cầu Nhật Bản)", province: "Đà Nẵng", description: "Heritage" }],
  });

  const deep = resolveHeroDeepLink("?dest=hoi-an&spot=chua-cau", destinations);
  assert.deepEqual(deep, { destIndex: 0, kind: "landmark", itemIndex: 0 });

  const dishDeep = resolveHeroDeepLink("?dest=hue&spot=bun-bo-hue", destinations);
  assert.deepEqual(dishDeep, { destIndex: 1, kind: "dish", itemIndex: 0 });

  assert.deepEqual(
    buildHeroActionRoute({
      type: "map",
      placeId: 14,
      dest: "hoi-an",
      destName: "Hội An",
      province: "Quảng Nam",
      itemName: "Chùa Cầu",
      latitude: 15.8772,
      longitude: 108.3261,
    }),
    {
      pathname: "/explore",
      externalUrl: "https://www.google.com/maps/search/?api=1&query=15.8772,108.3261",
    },
  );
  assert.deepEqual(
    buildHeroActionRoute({
      type: "map",
      dest: "hoi-an",
      destName: "Hội An",
      province: "Quảng Nam",
      itemName: "Chùa Cầu Hội An",
    }),
    {
      pathname: "/explore",
      params: { q: "Chùa Cầu Hội An" },
      externalUrl:
        "https://www.google.com/maps/search/?api=1&query=Ch%C3%B9a%20C%E1%BA%A7u%20H%E1%BB%99i%20An%2C%20H%E1%BB%99i%20An%2C%20Qu%E1%BA%A3ng%20Nam",
    },
  );
  assert.deepEqual(
    buildHeroActionRoute({ type: "itinerary", dest: "hoi-an", province: "Quảng Nam" }),
    { pathname: "/ai-chat", params: { dest: "hoi-an", province: "Quảng Nam" } },
  );
  assert.deepEqual(
    buildHeroActionRoute({ type: "tours", dest: "hue", query: "Huế" }),
    { pathname: "/booking/tours", params: { dest: "hue", q: "Huế" } },
  );
  assert.deepEqual(
    buildHeroActionRoute({ type: "hotels", dest: "ha-giang", query: "Hà Giang" }),
    { pathname: "/booking/hotels", params: { dest: "ha-giang", q: "Hà Giang" } },
  );

  const exhausted = checkHeroAiQuota({
    tier: "FREE",
    planName: "Cơ Bản (Free)",
    badge: null,
    unlimited: false,
    usedToday: 10,
    dailyLimit: 10,
    remaining: 0,
  });
  assert.equal(exhausted.allowed, false);
  assert.equal(exhausted.message, HERO_QUOTA_EXHAUSTED_MESSAGE);

  const vipQuota = checkHeroAiQuota({
    tier: "VIP",
    planName: "Explorer VIP",
    badge: "💎 Explorer",
    unlimited: true,
    usedToday: 50,
    dailyLimit: null,
    remaining: null,
  });
  assert.equal(vipQuota.allowed, true);
});

test("buildSingleDestinationModel resolves all 10 curated Vietnam destinations plus missing-data fallback", () => {
  const all10 = ["hoi-an", "hue", "ha-giang", "ha-long", "da-nang", "ninh-binh", "sa-pa", "phu-quoc", "ha-noi", "tp-hcm"];
  for (const slug of all10) {
    const model = buildSingleDestinationModel({
      idOrSlug: slug,
      worlds: DESTINATION_WORLDS,
      cultureRegions: TASTE_OF_VIETNAM_REGIONS,
      tours: [{ id: 1, name: `Tour ${slug}`, location: slug, province: slug, price: 1_000_000, rating: 4.9, status: "active" }],
      discountPercent: 10,
    });
    assert.equal(model.slug, slug, `Mismatch slug for ${slug}`);
    assert.ok(model.landmarks.length > 0, `Expected landmarks for ${slug}`);
    assert.ok(model.dishes.length > 0, `Expected dishes for ${slug}`);
  }

  const emptyDest = buildSingleDestinationModel({
    idOrSlug: "vu-tru-moi",
    worlds: DESTINATION_WORLDS,
    cultureRegions: TASTE_OF_VIETNAM_REGIONS,
  });
  assert.equal(emptyDest.landmarks.length, 0);
  assert.equal(emptyDest.dishes.length, 0);
});

test("quality profile caps mobile at medium, honors ?quality=low, and downgrades on <40fps for 2s", () => {
  const mobile = resolveInitialQualityProfile({ width: 390, cores: 8, memory: 8, search: "" });
  assert.equal(mobile.tier, "medium");

  const forcedLow = resolveInitialQualityProfile({ width: 1440, cores: 16, memory: 16, search: "?quality=low" });
  assert.equal(forcedLow.tier, "low");
  assert.equal(forcedLow.allowWebGL, false);
  assert.equal(forcedLow.maxPetals, 0);

  let downgradedTo = null;
  const mon = createFpsMonitor("high", (spec) => {
    downgradedTo = spec.tier;
  });
  // Simulate 30fps (33.3ms/frame) over 3.0 seconds (after 20-frame warmup)
  for (let ms = 100; ms <= 3000; ms += 34) {
    mon.sample(ms, 0.034);
  }
  assert.equal(downgradedTo, "medium");

  const hoiAnAsset = resolveResponsiveAsset("/images/hero-journey/HoiAn/mainHoiAn.jpg");
  assert.ok(hoiAnAsset.srcset.includes("640w"));
  assert.ok(hoiAnAsset.srcset.includes("1280w"));
  assert.ok(hoiAnAsset.srcset.includes("1920w"));
  assert.ok(hoiAnAsset.blurSrc.endsWith("-blur.webp"));
});
