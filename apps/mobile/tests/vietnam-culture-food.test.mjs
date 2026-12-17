import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  LOCAL_CULTURE_STORIES,
  SAMPLE_JOURNEY_PLANS,
  TASTE_OF_VIETNAM_REGIONS,
} from "../src/services/vietnam-culture-food.ts";

test("all 6 Vietnam culinary regions and local culture stories reference existing licensed local images", () => {
  assert.equal(TASTE_OF_VIETNAM_REGIONS.length, 6);
  assert.ok(LOCAL_CULTURE_STORIES.length >= 4);
  assert.ok(SAMPLE_JOURNEY_PLANS.length >= 2);

  const checkImageExists = (url) => {
    assert.ok(url.startsWith("/images/"), `Expected local verified image path: ${url}`);
    const fullPath = path.resolve(process.cwd(), "public", url.slice(1));
    assert.ok(fs.existsSync(fullPath), `Missing image asset on disk: ${fullPath}`);
  };

  for (const region of TASTE_OF_VIETNAM_REGIONS) {
    checkImageExists(region.landscapeUrl);
    assert.ok(region.dishes.length >= 1);
    for (const dish of region.dishes) {
      checkImageExists(dish.imageUrl);
      assert.ok(dish.attribution.length > 0);
      assert.ok(dish.license.length > 0);
    }
  }

  for (const story of LOCAL_CULTURE_STORIES) {
    checkImageExists(story.imageUrl);
    assert.ok(story.attribution.length > 0);
  }
});
