/* =====================================================================
   SCROLL JOURNEY MATH (pure, reused from hero-journey journey.js)
   - plateau(): dwell zone so each destination "holds" while scrolling
   - stage index / held progress / scroll position helpers
   ===================================================================== */

/** Smoothstep plateau: holds near each integer, eases between them. */
export const plateau = (f) => {
  const i = Math.floor(f);
  const x = Math.min(1, Math.max(0, (f - i - 0.22) / 0.56));
  return i + x * x * (3 - 2 * x);
};

/** Destination index for a pinned ScrollTrigger progress (0..1). */
export function stageIndexFromProgress(progress, count) {
  const n = Math.max(1, count | 0);
  const p = Math.min(1, Math.max(0, Number(progress) || 0));
  return Math.min(n - 1, Math.floor(p * n * 0.999));
}

/** Thread progress (0..1) that dwells on each destination. */
export function heldProgress(progress, count) {
  const n = Math.max(1, count | 0);
  if (n <= 1) return 0;
  const p = Math.min(1, Math.max(0, Number(progress) || 0));
  return plateau(p * (n - 1)) / (n - 1);
}

/** Scroll offset that lands inside the dwell zone of destination i. */
export function stagePosition(index, count, start, end) {
  const n = Math.max(1, count | 0);
  if (n <= 1) return start;
  const i = Math.max(0, Math.min(n - 1, index | 0));
  return start + ((i + 0.45) / n) * (end - start);
}

/** Pinned scroll length in px for N destinations. */
export function journeyScrollLength(count, viewportHeight) {
  return Math.max(1, (count | 0) - 1) * Math.max(1, viewportHeight || 1) * 0.7;
}

/** Keyboard step: +1 / -1 / 0 for arrow keys. */
export function keyToStageDelta(key) {
  if (key === 'ArrowRight' || key === 'ArrowDown') return 1;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return -1;
  return 0;
}
