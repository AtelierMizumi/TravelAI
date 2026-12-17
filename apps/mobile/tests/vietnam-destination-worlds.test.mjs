import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  DESTINATION_WORLDS,
  getDestinationWorldById,
  matchPlaceForDestinationWorld,
} from "../src/services/vietnam-destination-worlds.ts";

const EXPECTED_DESTINATION_IDS = [
  "hoi-an",
  "hue",
  "ha-giang",
  "ha-long",
  "da-nang",
  "ninh-binh",
  "sa-pa",
  "phu-quoc",
  "ha-noi",
  "tp-hcm",
];

function resolvePublicFile(url) {
  assert.ok(
    url.startsWith("/images/immersive/") || url.startsWith("/assets/immersive/"),
    `Expected /images/immersive/ URL, got: ${url}`,
  );
  const fullPath = path.resolve(process.cwd(), "public", url.slice(1));
  assert.ok(fs.existsSync(fullPath), `Missing asset on disk: ${fullPath}`);
  const stats = fs.statSync(fullPath);
  assert.ok(
    stats.size > 2048,
    `Expected asset > 2048 bytes, got ${stats.size} bytes for ${url}`,
  );
  return fullPath;
}

test("DESTINATION_WORLDS includes all 10 Vietnam destinations in order", () => {
  assert.equal(DESTINATION_WORLDS.length, 10);
  assert.deepEqual(
    DESTINATION_WORLDS.map((w) => w.id),
    EXPECTED_DESTINATION_IDS,
  );
});

test("every destination hero, midground, depth map, dish, and culture asset exists on disk (> 2048 bytes)", () => {
  for (const world of DESTINATION_WORLDS) {
    resolvePublicFile(world.heroDesktopUrl);
    resolvePublicFile(world.heroMobileUrl);
    resolvePublicFile(world.midgroundUrl);
    resolvePublicFile(world.depthMapUrl);

    assert.ok(world.dishes.length >= 1, `Expected dishes for ${world.id}`);
    for (const dish of world.dishes) {
      resolvePublicFile(dish.imageUrl);
      assert.ok(dish.ingredients.length >= 3, `Expected >= 3 ingredients for ${dish.id}`);
      assert.ok(dish.flavorCharacteristics.trim().length > 10);
      assert.ok(dish.localStory.trim().length > 10);
      assert.ok(dish.culturalSignificance.trim().length > 10);
      assert.ok(dish.attribution.trim().length > 0);
      assert.ok(dish.license.trim().length > 0);
    }

    assert.ok(world.cultureItems.length >= 2, `Expected >= 2 culture items for ${world.id}`);
    for (const item of world.cultureItems) {
      resolvePublicFile(item.imageUrl);
      assert.ok(item.description.trim().length > 10);
      assert.ok(item.culturalSignificance.trim().length > 10);
      assert.ok(item.attribution.trim().length > 0);
      assert.ok(item.license.trim().length > 0);
    }
  }
});

test("hoi-an, hue, and ha-giang each have >= 3 authentic dishes and >= 2 culture items", () => {
  for (const id of ["hoi-an", "hue", "ha-giang"]) {
    const world = getDestinationWorldById(id);
    assert.equal(world.id, id);
    assert.ok(world.dishes.length >= 3, `${id} should have >= 3 dishes`);
    assert.ok(world.cultureItems.length >= 2, `${id} should have >= 2 culture items`);
    for (const dish of world.dishes) {
      assert.ok(dish.ingredients.length > 0);
      assert.ok(dish.flavorCharacteristics.length > 0);
      assert.ok(dish.localStory.length > 0);
      assert.ok(dish.culturalSignificance.length > 0);
    }
    for (const item of world.cultureItems) {
      assert.ok(item.culturalSignificance.length > 0);
    }
  }
});

test("asset-manifest.json exists, parses cleanly, and contains >= 60 verified entries", () => {
  const manifestPath = path.resolve(process.cwd(), "public/assets/immersive/asset-manifest.json");
  assert.ok(fs.existsSync(manifestPath), "asset-manifest.json must exist");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.ok(Array.isArray(manifest), "asset-manifest.json must be a JSON array");
  assert.ok(manifest.length >= 60, `Expected >= 60 entries, got ${manifest.length}`);

  for (const entry of manifest) {
    assert.ok(typeof entry.id === "string" && entry.id.length > 0);
    assert.ok(["destinations", "cuisine", "culture", "monuments"].includes(entry.category));
    assert.ok(typeof entry.destinationId === "string" && entry.destinationId.length > 0);
    assert.ok(typeof entry.publicPath === "string" && entry.publicPath.startsWith("/assets/immersive/"));
    assert.ok(Number.isInteger(entry.width) && entry.width > 0);
    assert.ok(Number.isInteger(entry.height) && entry.height > 0);
    assert.ok(Number.isInteger(entry.bytes) && entry.bytes > 2048);
    assert.ok(typeof entry.sha256 === "string" && entry.sha256.length === 64);
    assert.ok(typeof entry.artist === "string" && entry.artist.length > 0);
    assert.ok(typeof entry.license === "string" && entry.license.length > 0);

    const diskPath = path.resolve(process.cwd(), "public", entry.publicPath.slice(1));
    assert.ok(fs.existsSync(diskPath), `Manifest file missing on disk: ${diskPath}`);
  }
});

test("getDestinationWorldById and matchPlaceForDestinationWorld work accurately", () => {
  assert.equal(getDestinationWorldById("ha-giang").name, "Hà Giang");
  assert.equal(getDestinationWorldById("  HUE ").id, "hue");
  assert.equal(getDestinationWorldById("non-existent-id").id, "hoi-an");

  const samplePlaces = [
    { id: 1, name: "Chợ Bến Thành", description: "Trung tâm Quận 1" },
    { id: 2, name: "Đèo Mã Pí Lèng", description: "Kỳ quan trên cao nguyên đá Hà Giang" },
    { id: 3, name: "Kinh thành cổ", description: "Quần thể Đại Nội Huế bên sông Hương" },
  ];

  const haGiangMatch = matchPlaceForDestinationWorld(
    getDestinationWorldById("ha-giang"),
    samplePlaces,
  );
  assert.equal(haGiangMatch?.id, 2);

  // Also test NFC normalization when input string is NFD-decomposed
  const nfdPlaces = [
    {
      id: 99,
      name: "Phố cổ Hội An".normalize("NFD"),
      description: "Di sản văn hóa".normalize("NFD"),
    },
  ];
  const hoiAnMatch = matchPlaceForDestinationWorld(getDestinationWorldById("hoi-an"), nfdPlaces);
  assert.equal(hoiAnMatch?.id, 99);

  // Description fallback match
  const hueMatch = matchPlaceForDestinationWorld(getDestinationWorldById("hue"), samplePlaces);
  assert.equal(hueMatch?.id, 3);

  assert.equal(matchPlaceForDestinationWorld(getDestinationWorldById("sa-pa"), []), undefined);
  assert.equal(matchPlaceForDestinationWorld(getDestinationWorldById("sa-pa"), null), undefined);
});
