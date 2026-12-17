import assert from "node:assert/strict";
import test from "node:test";
import { isReducedMotion } from "../src/hero-journey/utils.js";
import { resolveResponsiveAsset } from "../src/hero-journey/images.js";

test("a missing landmark photo falls back to a placeholder image, never an empty src", () => {
  for (const raw of [undefined, null, "", "   "]) {
    const asset = resolveResponsiveAsset(raw, "Cầu Vàng");
    assert.match(asset.src, /^data:image\/svg\+xml/, `no photo (${JSON.stringify(raw)}) must yield an SVG placeholder`);
    assert.equal(asset.src, asset.originalSrc);
    assert.equal(asset.srcset, "");
  }
});

test("reduced motion is read from prefers-reduced-motion and defaults to off", () => {
  const original = globalThis.window;
  try {
    globalThis.window = { matchMedia: () => ({ matches: true }) };
    assert.equal(isReducedMotion(), true);
    globalThis.window = { matchMedia: () => ({ matches: false }) };
    assert.equal(isReducedMotion(), false);
  } finally {
    globalThis.window = original;
  }
});
