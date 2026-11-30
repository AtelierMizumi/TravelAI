import assert from "node:assert/strict";
import test from "node:test";
import { TRIP } from "../src/hero-journey/data.js";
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

test("Hero TRIP fallback dataset defines Hoi An first with valid landmarks and dishes", () => {
  assert.ok(Array.isArray(TRIP.destinations));
  assert.equal(TRIP.destinations.length, 3);
  assert.equal(TRIP.destinations[0].slug, "hoi-an");
  assert.equal(TRIP.destinations[0].key, "Hội An");
  assert.equal(TRIP.destinations[0].province, "Đà Nẵng");

  for (const dest of TRIP.destinations) {
    assert.ok(dest.slug && dest.key && dest.line && dest.ink && dest.accent);
    assert.ok(dest.landmarks.length >= 2);
    assert.ok(dest.dishes.length >= 2);
    for (const lm of dest.landmarks) {
      assert.ok(lm.id && lm.name && lm.short && lm.desc && lm.history && lm.mapUrl);
    }
    for (const ds of dest.dishes) {
      assert.ok(ds.id && ds.name && ds.short && ds.desc && ds.taste && ds.whereToEat && ds.mapUrl);
    }
  }
});

test("buildHeroDestinationsFromApi maps places, admin hero metadata, member pricing, and sponsored frame", () => {
  const destinations = buildHeroDestinationsFromApi({
    provinces: [],
    places: [
      {
        id: 101,
        name: "Chùa Cầu Hội An",
        province: "Hội An",
        description: "Biểu tượng kiến trúc phố cổ",
        imageUrl: "/images/hero-journey/HoiAn/chuaCau.jpg",
        heroOrder: 1,
        heroTagline: "Biên tập trực tiếp từ Admin",
        heroAccent: "#E07B4E",
      },
      {
        id: 202,
        name: "Vịnh Hạ Long",
        province: "Quảng Ninh",
        description: "Di sản thiên nhiên thế giới",
        imageUrl: "/images/immersive/destinations/ha-long-hero-desktop.webp",
        heroOrder: 4,
      },
    ],
    tours: [
      {
        id: 11,
        name: "Tour Phố Cổ Hội An 1 ngày",
        location: "Hội An, Quảng Nam",
        province: "Hội An",
        price: 1000000,
        rating: 4.9,
        status: "active",
      },
    ],
    hotels: [
      {
        id: 21,
        name: "Hội An Riverside Hotel",
        location: "Hội An",
        province: "Hội An",
        price: 2000000,
        rating: 4.8,
        status: "active",
      },
    ],
    discountPercent: 10,
    sponsoredCampaigns: [
      {
        id: "camp-1",
        headline: "Ưu đãi Hội An cuối tuần",
        targetKind: "TOUR",
        targetId: 11,
        targetName: "Tour Phố Cổ Hội An 1 ngày",
        targetProvince: "Hội An",
        targetPrice: 1000000,
        sponsoredLabel: "Tài trợ",
      },
    ],
  });

  const hoiAn = destinations.find((d) => d.slug === "hoi-an");
  assert.ok(hoiAn);
  assert.equal(hoiAn.line, "Biên tập trực tiếp từ Admin");
  assert.equal(hoiAn.accent, "#E07B4E");
  assert.equal(hoiAn.tours[0].memberPrice, 900000);
  assert.equal(hoiAn.hotels[0].memberPrice, 1800000);
  assert.equal(hoiAn.landmarks.filter((lm) => lm.isSponsored).length, 1);
  assert.ok(destinations.some((d) => d.province === "Quảng Ninh"));
});

test("loadSyncedHeroDestinations caches API results and falls back to data.js on timeout or offline error", async () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
  const origFetch = globalThis.fetch;
  const origWindow = globalThis.window;
  globalThis.window = { sessionStorage: mockStorage };

  try {
    // Offline rejection -> fallback
    globalThis.fetch = async () => {
      throw new Error("ECONNREFUSED");
    };
    const offline = await loadSyncedHeroDestinations({
      apiBase: "http://127.0.0.1:1/api",
      timeoutMs: 120,
    });
    assert.equal(offline.source, "fallback");
    assert.equal(offline.destinations[0].slug, "hoi-an");

    // Slow API (> timeoutMs) -> fallback
    globalThis.fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("AbortError")));
      });
    const slow = await loadSyncedHeroDestinations({
      apiBase: "http://127.0.0.1:8080/api",
      timeoutMs: 30,
    });
    assert.equal(slow.source, "fallback");

    // Successful API -> cached in sessionStorage
    let fetchCalls = 0;
    globalThis.fetch = async (url) => {
      fetchCalls += 1;
      const body = String(url).includes("/places/provinces")
        ? [
            {
              province: "Hội An",
              placeCount: 1,
              heroOrder: 1,
              heroTagline: "Phố cổ đèn lồng",
              heroAccent: "#E07B4E",
              heroImageUrl: "/images/hero-journey/HoiAn/mainHoiAn.jpg",
              places: [{ id: 1, name: "Hội An", province: "Hội An", description: "Phố cổ", heroOrder: 1 }],
            },
          ]
        : [];
      return { ok: true, json: async () => body };
    };
    const live = await loadSyncedHeroDestinations({
      apiBase: "http://127.0.0.1:8080/api",
    });
    assert.equal(live.source, "api");
    assert.ok(store.has(HERO_API_CACHE_KEY));
    const callsAfterLive = fetchCalls;

    const cached = await loadSyncedHeroDestinations({
      apiBase: "http://127.0.0.1:8080/api",
    });
    assert.equal(cached.source, "api");
    assert.equal(fetchCalls, callsAfterLive);
  } finally {
    globalThis.fetch = origFetch;
    if (origWindow === undefined) delete globalThis.window;
    else globalThis.window = origWindow;
  }
});

test("resolveHeroDeepLink, buildHeroActionRoute, buildSingleDestinationModel, and checkHeroAiQuota work cleanly", () => {
  const dests = buildHeroDestinationsFromApi({ provinces: [], places: [], tours: [], hotels: [] });
  const link = resolveHeroDeepLink("?dest=hue&spot=bun-bo-hue", dests);
  assert.ok(link);
  assert.equal(dests[link.destIndex].slug, "hue");
  assert.equal(link.kind, "dish");

  const tourRoute = buildHeroActionRoute({ type: "tours", dest: "hue", query: "Huế" });
  assert.equal(tourRoute.pathname, "/booking/tours");
  assert.equal(tourRoute.params?.dest, "hue");

  const mapRoute = buildHeroActionRoute({
    type: "map",
    destName: "Hội An",
    itemName: "Chùa Cầu",
    latitude: 15.8771,
    longitude: 108.3261,
  });
  assert.ok(mapRoute.externalUrl?.includes("15.8771,108.3261"));

  const single = buildSingleDestinationModel({ idOrSlug: "hoi-an" });
  assert.equal(single.slug, "hoi-an");
  assert.ok(single.landmarks.length > 0);

  const exhausted = checkHeroAiQuota({ unlimited: false, remaining: 0, dailyLimit: 10 });
  assert.equal(exhausted.allowed, false);
  assert.equal(exhausted.message, HERO_QUOTA_EXHAUSTED_MESSAGE);

  const vip = checkHeroAiQuota({ unlimited: true, remaining: null, dailyLimit: null });
  assert.equal(vip.allowed, true);
});

test("buildHeroDestinationsFromApi derives catalog matching, titles, and stage bg from Place metadata without special-casing", () => {
  const destinations = buildHeroDestinationsFromApi({
    provinces: [],
    places: [
      {
        id: 1,
        name: "Chùa Cầu (Cầu Nhật Bản)",
        landmarkCode: "chua_cau_hoi_an",
        province: "Đà Nẵng",
        description: "Di tích kiến trúc cổ kính tại Hội An",
        imageUrl: "/images/landmarks/chua_cau_hoi_an.jpg",
        heroOrder: 1,
      },
      {
        id: 2,
        name: "Lăng Khải Định (Ứng Lăng)",
        landmarkCode: "lang_khai_dinh",
        province: "Huế",
        description: "Lăng tẩm triều Nguyễn",
        imageUrl: "/images/landmarks/lang_khai_dinh.jpg",
        heroOrder: 2,
      },
      {
        id: 3,
        name: "Cầu Rồng",
        landmarkCode: "cau_rong",
        province: "Đà Nẵng",
        description: "Biểu tượng sông Hàn Đà Nẵng",
        imageUrl: "/images/landmarks/cau_rong.jpg",
        heroOrder: 4,
      },
    ],
  });

  const hoiAn = destinations.find((d) => d.slug === "hoi-an");
  const hue = destinations.find((d) => d.slug === "hue");
  const daNang = destinations.find((d) => d.province === "Đà Nẵng" && d.slug !== "hoi-an");

  assert.ok(hoiAn && hue && daNang);
  assert.equal(hoiAn.landmarks[0].name, "Chùa Cầu Hội An");
  assert.equal(hue.landmarks[0].name, "Lăng Khải Định");
  assert.equal(hoiAn.bg, "/images/hero-journey/HoiAn/mainHoiAn.jpg");
  assert.equal(hue.bg, "/images/immersive/destinations/hue-hero-desktop.webp");
  assert.ok(!hoiAn.landmarks.some((lm) => lm.name === "Cầu Rồng"));
});
