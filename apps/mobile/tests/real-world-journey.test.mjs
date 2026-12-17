import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateRealWorldJourney,
  formatCoordinates,
  REAL_WORLD_JOURNEY_STOPS,
  wrapCyclicProgress,
} from "../src/components/intro-3d/real-world-journey.ts";

test("all 7 sequential Vietnam walking viewpoints include unique MiDaS depth maps and gentle orientation", () => {
  assert.equal(REAL_WORLD_JOURNEY_STOPS.length, 7);
  const uniqueDepthMaps = new Set();
  for (const stop of REAL_WORLD_JOURNEY_STOPS) {
    assert.ok(stop.imageUrl.startsWith("/images/journey/"));
    assert.ok(stop.depthMapUrl.endsWith("-depth.png"));
    uniqueDepthMaps.add(stop.depthMapUrl);
    assert.ok(stop.camEnd[2] < stop.camStart[2], `${stop.id} camera must walk forward`);
    assert.ok(Math.abs(stop.yawEnd - stop.yawStart) <= 0.25, "gentle head turn without dizziness");
    assert.ok(stop.sourceUrl.startsWith("https://commons.wikimedia.org/"));
  }
  assert.equal(uniqueDepthMaps.size, 7);
});

test("cyclic walking journey wraps seamlessly both forward and backward", () => {
  assert.equal(Number(wrapCyclicProgress(-0.1).toFixed(4)), 0.9);
  assert.equal(Number(wrapCyclicProgress(1.15).toFixed(4)), 0.15);

  const back = evaluateRealWorldJourney(-0.02);
  assert.equal(back.currentIndex, 6);
  assert.equal(back.nextIndex, 0);

  const fwd = evaluateRealWorldJourney(1.01);
  assert.equal(fwd.currentIndex, 0);
  assert.equal(fwd.prevIndex, 6);

  const hoiAn = evaluateRealWorldJourney(0);
  assert.equal(formatCoordinates(hoiAn.lat, hoiAn.lng), "15.8774° N · 108.3261° E");
});
