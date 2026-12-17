import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Security regression: image fallbacks must not be built as inline JS from data
// (the original onerror="...${url}..." string was a DOM XSS sink).
test('destination-frames.js builds no inline on* handlers from data', () => {
  const src = fs.readFileSync(path.resolve(import.meta.dirname, '../src/hero-journey/destination-frames.js'), 'utf8');
  assert.doesNotMatch(src, /\son[a-z]+="/i, 'no inline event-handler attributes in markup strings');
});
