import { test } from "node:test";
import assert from "node:assert/strict";
import { buildHeroDestinationsFromApi, buildSingleDestinationModel, findDestinationPlace } from "../src/services/hero-sync.ts";
import { contrastRatio } from "../src/services/contrast.js";
import { DARK_TOKENS, LIGHT_TOKENS } from "../src/services/theme-tokens.ts";
import { TASTE_OF_VIETNAM_REGIONS } from "../src/services/vietnam-culture-food.ts";
import { DESTINATION_WORLDS } from "../src/services/vietnam-destination-worlds.ts";

// The live catalogue: names, provinces and codes as the API returns them.
const places = [
  ["Hồ Hoàn Kiếm", "Hà Nội", "ho_hoan_kiem"],
  ["Văn Miếu - Quốc Tử Giám", "Hà Nội", "van_mieu"],
  ["Vịnh Hạ Long", "Quảng Ninh", null],
  ["Đại Nội Huế", "Thừa Thiên Huế", null],
  ["Cầu Rồng", "Đà Nẵng", "cau_rong"],
  ["Bà Nà Hills", "Đà Nẵng", null],
  ["Phố cổ Hội An", "Quảng Nam", null],
  ["Nhà thờ Đức Bà Sài Gòn", "Hồ Chí Minh", "nha_tho_duc_ba"],
  ["Chợ Bến Thành", "Hồ Chí Minh", "cho_ben_thanh"],
  ["Phú Quốc", "Kiên Giang", null],
  ["Sa Pa", "Lào Cai", null],
  ["Tràng An", "Ninh Bình", null],
  ["Cầu Long Biên", "Hà Nội", "cau_long_bien"],
  ["Cầu Vàng (Bà Nà Hills)", "Đà Nẵng", "cau_vang"],
  ["Chùa Cầu (Cầu Nhật Bản)", "Đà Nẵng", "chua_cau_hoi_an"],
  ["Chùa Linh Ứng (Bán đảo Sơn Trà)", "Đà Nẵng", "chua_linh_ung"],
  ["Chùa Một Cột", "Hà Nội", "chua_mot_cot"],
  ["Chùa Trấn Quốc", "Hà Nội", "chua_tran_quoc"],
  ["Dinh Độc Lập (Dinh Thống Nhất)", "Hồ Chí Minh", "dinh_doc_lap"],
  ["Lăng Khải Định (Ứng Lăng)", "Huế", "lang_khai_dinh"],
  ["Lăng Tự Đức (Khiêm Lăng)", "Huế", "lang_tu_duc"],
  ["Ngọ Môn (Đại Nội Huế)", "Huế", "ngo_mon_hue"],
  ["Danh thắng Ngũ Hành Sơn", "Đà Nẵng", "ngu_hanh_son"],
  ["Thánh Địa Mỹ Sơn", "Đà Nẵng", "thanh_dia_my_son"],
].map(([name, province, landmarkCode], i) => ({
  id: i + 1, name, province, landmarkCode, description: `Giới thiệu ${name}.`, imageUrl: `https://example.test/media/${i + 1}.jpg`,
}));

const page = (idOrSlug, place = null) => buildSingleDestinationModel({
  idOrSlug: String(idOrSlug), place, allPlaces: places, worlds: DESTINATION_WORLDS, cultureRegions: TASTE_OF_VIETNAM_REGIONS,
});
const pages = [...places.map((p) => [p.name, page(p.id, p)]), ...DESTINATION_WORLDS.map((w) => [w.id, page(w.id)])];
const names = (model) => model.landmarks.map((l) => l.name);

test("every place on a destination page shows its own photo", () => {
  for (const [label, model] of pages) {
    for (const landmark of model.landmarks) {
      const place = places.find((p) => p.name === landmark.name);
      if (place) assert.equal(landmark.img, place.imageUrl, `${label}: ${landmark.name}`);
    }
  }
});

test("a destination page never repeats a photo or a landmark", () => {
  for (const [label, model] of pages) {
    const photos = model.landmarks.map((l) => l.img);
    assert.equal(new Set(photos).size, photos.length, `${label}: ${photos}`);
  }
  assert.equal(names(page(20, places[19])).filter((n) => n.includes("Khải Định")).length, 1);
  assert.equal(names(page(19, places[18])).filter((n) => n.includes("Dinh Độc Lập")).length, 1);
  assert.ok(!names(page("tp-hcm")).includes("Chợ Bến Thành & Nhà thờ Đức Bà Sài Gòn"), "both are already shown");
  assert.equal(names(page(15, places[14])).filter((n) => n.startsWith("Chùa Cầu")).length, 1);
});

test("a place without a photo is not shown under somebody else's", () => {
  const bare = { ...places[15], imageUrl: null };
  const model = (place) => buildSingleDestinationModel({
    idOrSlug: String(place.id), place, allPlaces: places.map((p) => (p.id === bare.id ? bare : p)), worlds: DESTINATION_WORLDS,
  });
  assert.ok(!names(model(places[4])).includes(bare.name));
  assert.equal(names(model(bare))[0], bare.name, "its own page still opens with it");
});

test("a destination address opens the destination, not the first place in its province", () => {
  for (const world of DESTINATION_WORLDS) {
    const found = findDestinationPlace(places, world.id, DESTINATION_WORLDS);
    assert.ok(!found || found.name === world.name, `${world.id} opened ${found?.name}`);
  }
  assert.equal(findDestinationPlace(places, "sa-pa", DESTINATION_WORLDS)?.name, "Sa Pa");
  assert.equal(findDestinationPlace(places, "5", DESTINATION_WORLDS)?.name, "Cầu Rồng");
  assert.equal(findDestinationPlace(places, "chua-mot-cot", DESTINATION_WORLDS)?.name, "Chùa Một Cột");
  assert.equal(findDestinationPlace([{ id: 90, name: "Hồ Xuân Hương", province: "Lâm Đồng" }], "lam-dong", DESTINATION_WORLDS)?.id, 90);
});

test("two catalogue places with similar names are both shown", () => {
  const market = { id: 91, name: "Chợ Sa Pa", province: "Lào Cai", landmarkCode: null, imageUrl: "https://example.test/media/91.jpg" };
  const model = buildSingleDestinationModel({ idOrSlug: "11", place: places[10], allPlaces: [...places, market], worlds: DESTINATION_WORLDS });
  assert.deepEqual(names(model).slice(0, 2), ["Sa Pa", "Chợ Sa Pa"]);
});

test("a place page uses that place's photo as its background", () => {
  for (const place of places) assert.equal(page(place.id, place).bg, place.imageUrl, place.name);
  assert.match(page("ha-noi").bg, /ha-noi-hero/);
});

test("a place page opens with that place", () => {
  for (const place of places) assert.equal(names(page(place.id, place))[0], place.name);
});

test("Đà Nẵng and Hội An pages do not borrow each other's landmarks", () => {
  // Both are in Đà Nẵng province since the 2025 merger.
  const daNang = ["Cầu Rồng", "Bà Nà Hills", "Cầu Vàng (Bà Nà Hills)", "Chùa Linh Ứng (Bán đảo Sơn Trà)", "Danh thắng Ngũ Hành Sơn"];
  for (const name of daNang) {
    const place = places.find((p) => p.name === name);
    for (const shown of names(page(place.id, place))) assert.doesNotMatch(shown, /Hội An|Phúc Kiến|Sông Hoài|Mỹ Sơn|Chùa Cầu/, `${name}: ${shown}`);
  }
  for (const shown of names(page("hoi-an"))) assert.ok(!daNang.includes(shown), `hoi-an: ${shown}`);
});

test("the home page shows a catalogue place with its own photo", () => {
  for (const stage of buildHeroDestinationsFromApi({ places })) {
    for (const landmark of stage.landmarks) {
      const place = places.find((p) => p.name === landmark.name);
      if (place) assert.equal(landmark.img, place.imageUrl, `${stage.key}: ${landmark.name}`);
    }
  }
});

test("the destination accent is readable on the dark card and under dark text", () => {
  const admin = { ...places[0], heroAccent: "#300000" };
  const broken = { ...places[0], heroAccent: "red" };
  for (const [label, model] of [...pages, ["admin color", page(1, admin)], ["invalid color", page(1, broken)]]) {
    for (const night of [LIGHT_TOKENS.night, DARK_TOKENS.night]) {
      const ratio = contrastRatio(model.accent, night);
      assert.ok(ratio >= 4.5, `${label}: ${model.accent} is ${ratio.toFixed(2)}:1 on ${night}`);
    }
  }
});

test("curated accents stand out on photos like the home page's own", () => {
  for (const [label, model] of pages) assert.ok(contrastRatio(model.accent, LIGHT_TOKENS.night) >= 9, `${label}: ${model.accent}`);
});

test("text colors reach 4.5:1 on every surface they are used on", () => {
  for (const t of [LIGHT_TOKENS, DARK_TOKENS]) {
    for (const ink of ["ink", "inkMuted", "muted", "accent", "success", "warning", "danger"]) {
      for (const surface of ["bg", "surface", "surfaceAlt"]) {
        const ratio = contrastRatio(t[ink], t[surface]);
        assert.ok(ratio >= 4.5, `${t.mode}: ${ink} on ${surface} is ${ratio.toFixed(2)}:1`);
      }
    }
    for (const [ink, soft] of [["accent", "accentSoft"], ["success", "successSoft"], ["warning", "warningSoft"], ["danger", "dangerSoft"]]) {
      for (const under of ["bg", "surface"]) {
        const ratio = contrastRatio(t[ink], t[soft], t[under]);
        assert.ok(ratio >= 4.5, `${t.mode}: ${ink} on ${soft} over ${under} is ${ratio.toFixed(2)}:1`);
      }
    }
    assert.ok(contrastRatio(t.onAccent, t.accent) >= 4.5, `${t.mode}: onAccent`);
  }
});
