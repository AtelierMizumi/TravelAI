import test from "node:test";
import assert from "node:assert/strict";
import {
  computeScrollProgress,
  evaluateIntroTimeline,
  INTRO_CAPTIONS,
  resolveIntroPhase,
} from "../src/components/intro-3d/Travel3DController.ts";

test("intro timeline progresses cleanly across all 4 phases", () => {
  assert.equal(resolveIntroPhase(0), "opening");
  assert.equal(resolveIntroPhase(0.45), "exploration");
  assert.equal(resolveIntroPhase(0.8), "transition");
  assert.equal(resolveIntroPhase(0.96), "reveal");
  assert.equal(INTRO_CAPTIONS.length, 3);
});

test("camera flies forward through Vietnamese bay and frames out cleanly during transition", () => {
  const start = evaluateIntroTimeline(0, 0, 0, false);
  const mid = evaluateIntroTimeline(0.5, 0.5, -0.5, false);
  const end = evaluateIntroTimeline(1, 0, 0, false);

  assert.equal(start.phase, "opening");
  assert.equal(start.stageScale, 1);
  assert.equal(start.stageRadius, 0);

  // Camera advances forward along -Z into the bay
  assert.ok(mid.position[2] < start.position[2]);
  assert.ok(end.position[2] < mid.position[2]);

  // Transition phase frames and fades overlay cleanly into homepage
  assert.ok(end.stageScale < 1);
  assert.ok(end.stageRadius > 0);
  assert.equal(end.overlayOpacity, 0);
});

test("reduced motion disables stage scaling and pointer camera offset", () => {
  const reduced = evaluateIntroTimeline(0.95, 1, 1, true);
  assert.equal(reduced.stageScale, 1);
  assert.equal(reduced.stageRadius, 0);
  const noPtr = evaluateIntroTimeline(0.95, 0, 0, true);
  assert.deepEqual(reduced.position, noPtr.position);
});

test("scroll progress clamps accurately between 0 and 1", () => {
  assert.equal(computeScrollProgress(0, 0, 2900, 900), 0);
  assert.equal(computeScrollProgress(1000, 0, 2900, 900), 0.5);
  assert.equal(computeScrollProgress(2500, 0, 2900, 900), 1);
});
