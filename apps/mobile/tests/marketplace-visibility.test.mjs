import assert from "node:assert/strict";
import test from "node:test";
import {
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
