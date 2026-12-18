import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  MARKETPLACE_ENABLED,
  MARKETPLACE_ENTRY_TILES,
  marketplaceTilesVisible,
} from "../src/services/feature-flags.ts";

// The backend has no /api/marketplace routes yet. Profile entry points must stay hidden.
test("marketplace tiles are hidden while the backend lacks /api/marketplace", () => {
  assert.equal(marketplaceTilesVisible(), false);
});

test("the marketplace entry list covers every marketplace route linked from profile", () => {
  assert.deepEqual(
    MARKETPLACE_ENTRY_TILES.map((tile) => tile.href).sort(),
    ["/marketplace/checkout", "/marketplace/premium", "/marketplace/shop"],
  );
});

test("AdBanner, Banner3DCarousel, and Admin gate /marketplace calls behind MARKETPLACE_ENABLED", () => {
  assert.equal(MARKETPLACE_ENABLED, false);
  const srcRoot = path.resolve(import.meta.dirname, "../src");
  const adBanner = fs.readFileSync(path.join(srcRoot, "components/ad-banner.tsx"), "utf8");
  const carousel = fs.readFileSync(path.join(srcRoot, "components/banner-3d-carousel.tsx"), "utf8");
  const admin = fs.readFileSync(path.join(srcRoot, "app/admin.tsx"), "utf8");

  assert.match(adBanner, /MARKETPLACE_ENABLED/);
  assert.match(carousel, /MARKETPLACE_ENABLED/);
  assert.match(admin, /MARKETPLACE_ENABLED/);
});
