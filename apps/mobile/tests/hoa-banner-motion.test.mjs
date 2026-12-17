import test from "node:test";
import assert from "node:assert/strict";
import {
  applyStopPlateau,
  computeDeckSpread,
  computeIrisMaskRadius,
  computeRadialWipeOrigin,
  splitVietnameseWordsNFC,
  stepPendulum,
} from "../src/services/hoa-banner-motion.ts";

test("applyStopPlateau holds each stop steady in the dwell zone then smoothsteps to 1", () => {
  assert.equal(applyStopPlateau(0), 0);
  assert.equal(applyStopPlateau(0.18), 0);
  assert.equal(applyStopPlateau(1), 1);

  const mid = applyStopPlateau(0.61);
  assert.ok(mid > 0.35 && mid < 0.65, `expected mid transition, got ${mid}`);
  assert.ok(applyStopPlateau(0.75) > mid);
});

test("stepPendulum responds to wind/drag push, clamps extremes, and snaps cleanly to rest", () => {
  const pushed = stepPendulum(0, 0, 12, 1 / 60);
  assert.ok(pushed.velocity > 0);
  assert.ok(pushed.angle > 0);
  assert.equal(pushed.settled, false);

  const clamped = stepPendulum(0.95, 25, 40, 0.05, 9, 1.4, 0.55);
  assert.equal(clamped.angle, 0.55);

  const settled = stepPendulum(0.0002, -0.0003, 0, 1 / 60);
  assert.equal(settled.angle, 0);
  assert.equal(settled.velocity, 0);
  assert.equal(settled.settled, true);
});

test("computeDeckSpread fans background deck layers symmetrically during drag and sway", () => {
  const restMid = computeDeckSpread(1, 0, 0);
  const restBack = computeDeckSpread(2, 0, 0);
  assert.ok(restBack.translateY < restMid.translateY);
  assert.ok(restBack.scale < restMid.scale);

  const draggedMid = computeDeckSpread(1, 0.8, 3);
  const draggedBack = computeDeckSpread(2, 0.8, 3);
  assert.notEqual(draggedMid.translateX, 0);
  assert.ok(Math.abs(draggedBack.translateX) > Math.abs(draggedMid.translateX));
  assert.ok(Math.abs(draggedBack.rotateDeg) > Math.abs(draggedMid.rotateDeg));
});

test("computeRadialWipeOrigin clamps pointer coordinates into percentage origin and ripple radius", () => {
  const center = computeRadialWipeOrigin(null, null, 100, 200, 800, 400);
  assert.equal(center.oxPct, 50);
  assert.equal(center.oyPct, 50);
  assert.ok(center.maxRadiusPx > 800);

  const click = computeRadialWipeOrigin(300, 300, 100, 200, 800, 400);
  assert.equal(click.oxPct, 25);
  assert.equal(click.oyPct, 25);

  const outOfBounds = computeRadialWipeOrigin(-500, 9999, 0, 0, 600, 300);
  assert.equal(outOfBounds.oxPct, 8);
  assert.equal(outOfBounds.oyPct, 92);
});

test("computeIrisMaskRadius starts at 0 and reaches full viewport diagonal coverage at 1", () => {
  assert.equal(computeIrisMaskRadius(0, 1280, 800), 0);
  const half = computeIrisMaskRadius(0.5, 1280, 800);
  const full = computeIrisMaskRadius(1, 1280, 800);
  const diagHalf = Math.hypot(1280, 800) * 0.5;
  assert.ok(half > 0 && half < full);
  assert.ok(full > diagHalf, `expected ${full} > ${diagHalf}`);
});

test("splitVietnameseWordsNFC keeps combined Vietnamese diacritics intact per character", () => {
  // Decomposed NFD input should normalize to NFC so accents never split from vowels
  const nfd = "Đi để thấy, chạm để khám phá.".normalize("NFD");
  const words = splitVietnameseWordsNFC(nfd);
  assert.equal(words.length, 7);
  assert.equal(words[0].word, "Đi");
  assert.deepEqual(words[1].chars, ["đ", "ể"]);
  assert.deepEqual(words[3].chars, ["c", "h", "ạ", "m"]);
});
