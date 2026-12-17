import test from "node:test";
import assert from "node:assert/strict";
import {
  mapClientPointToFrame,
  THREEUI_CANONICAL_SOURCE_URL,
  THREEUI_REPO_URL,
  TRAVEL_BANNER_CONTENT,
} from "../src/components/threeui/travel-3d-banner-logic.ts";

test("Travel3DBanner points to official MengTo/threeui repo and canonical source", () => {
  assert.equal(THREEUI_REPO_URL, "https://github.com/MengTo/threeui");
  assert.equal(THREEUI_CANONICAL_SOURCE_URL, "/landing-pages/kage.html");
  assert.equal(TRAVEL_BANNER_CONTENT.title, "Khám phá Việt Nam theo cách hoàn toàn mới");
  assert.equal(TRAVEL_BANNER_CONTENT.primaryCta.href, "/explore");
  assert.equal(TRAVEL_BANNER_CONTENT.secondaryCta.href, "/ai-chat");
});

test("pointer and touch coordinates clamp safely into the 3D banner bounds", () => {
  const rect = { left: 100, top: 50, width: 1000, height: 600 };
  assert.deepEqual(mapClientPointToFrame(600, 350, rect), { x: 500, y: 300 });
  assert.deepEqual(mapClientPointToFrame(-20, 999, rect), { x: 0, y: 600 });
  assert.equal(mapClientPointToFrame(100, 100, { left: 0, top: 0, width: 0, height: 600 }), null);
});
