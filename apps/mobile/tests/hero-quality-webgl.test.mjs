import test from 'node:test';
import assert from 'node:assert/strict';
import { getQualitySpec, resolveInitialQualityProfile } from '../src/hero-journey/quality.js';

// R1 (no-WebGL): the decision that routes destination-frames to the flat-DOM rails.
// The DOM branch itself needs a browser; it is covered by the Playwright hero specs.
const base = { width: 1440, cores: 8, memory: 8, saveData: false, reducedMotion: false };

test('?quality=low and ?flat=1 both disable WebGL', () => {
  assert.equal(resolveInitialQualityProfile({ ...base, search: '?quality=low' }).allowWebGL, false);
  assert.equal(resolveInitialQualityProfile({ ...base, search: '?flat=1' }).allowWebGL, false);
});

test('reduced motion and save-data fall back to the low (no-WebGL) profile', () => {
  assert.equal(resolveInitialQualityProfile({ ...base, search: '', reducedMotion: true }).tier, 'low');
  assert.equal(resolveInitialQualityProfile({ ...base, search: '', saveData: true }).tier, 'low');
});

test('an explicit ?quality=high override wins over weak hardware', () => {
  const spec = resolveInitialQualityProfile({ ...base, search: '?quality=high', cores: 1, memory: 1 });
  assert.equal(spec.tier, 'high');
  assert.equal(spec.allowWebGL, true);
});

test('unknown tiers fall back to medium, which keeps WebGL', () => {
  assert.equal(getQualitySpec('ultra').tier, 'medium');
  assert.equal(getQualitySpec('medium').allowWebGL, true);
});
