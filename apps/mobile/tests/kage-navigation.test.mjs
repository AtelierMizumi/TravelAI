import test from "node:test";
import assert from "node:assert/strict";
import {
  clampChapterIndex,
  evaluateTouchSwipe,
  KAGE_SWIPE_COOLDOWN_MS,
  mapNavigationKeyToDelta,
} from "../src/components/kage/kage-navigation.ts";

test("deliberate vertical touch flick steps exactly one chapter and respects cooldown", () => {
  // Swipe up -> next chapter (+1)
  assert.equal(
    evaluateTouchSwipe({
      startX: 180,
      startY: 500,
      endX: 185,
      endY: 380,
      elapsedMs: 180,
      lastTransitionAt: 0,
      nowMs: 2000,
    }),
    1,
  );

  // Swipe down -> previous chapter (-1)
  assert.equal(
    evaluateTouchSwipe({
      startX: 180,
      startY: 300,
      endX: 175,
      endY: 420,
      elapsedMs: 210,
      lastTransitionAt: 0,
      nowMs: 3000,
    }),
    -1,
  );

  // Within cooldown -> blocked to prevent multi-scene skipping
  assert.equal(
    evaluateTouchSwipe({
      startX: 180,
      startY: 500,
      endX: 180,
      endY: 350,
      elapsedMs: 150,
      lastTransitionAt: 3000,
      nowMs: 3000 + KAGE_SWIPE_COOLDOWN_MS - 50,
    }),
    0,
  );
});

test("slow vertical scroll and horizontal gestures do not hijack native scroll", () => {
  // Slow drag (> 450ms) lets native scroll run freely
  assert.equal(
    evaluateTouchSwipe({
      startX: 180,
      startY: 500,
      endX: 180,
      endY: 300,
      elapsedMs: 700,
      lastTransitionAt: 0,
      nowMs: 5000,
    }),
    0,
  );

  // Horizontal gesture ignored
  assert.equal(
    evaluateTouchSwipe({
      startX: 100,
      startY: 400,
      endX: 280,
      endY: 340,
      elapsedMs: 180,
      lastTransitionAt: 0,
      nowMs: 6000,
    }),
    0,
  );
});

test("keyboard navigation maps PageUp/PageDown/ArrowUp/ArrowDown safely", () => {
  assert.equal(mapNavigationKeyToDelta("PageDown"), 1);
  assert.equal(mapNavigationKeyToDelta("ArrowDown"), 1);
  assert.equal(mapNavigationKeyToDelta("PageUp"), -1);
  assert.equal(mapNavigationKeyToDelta("ArrowUp"), -1);
  assert.equal(mapNavigationKeyToDelta("Enter"), 0);
  assert.equal(clampChapterIndex(-1, 6), 0);
  assert.equal(clampChapterIndex(9, 6), 5);
});
