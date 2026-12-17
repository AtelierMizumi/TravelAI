/**
 * Banner motion & choreography primitives adapted from hoa-kit
 * (plateau scroll detent, damped pendulum wind physics, radial circle wipe,
 * iris-out mask reveal, and NFC-safe Vietnamese word/character splitting).
 */

export interface PendulumStepResult {
  angle: number;
  velocity: number;
  settled: boolean;
}

export interface DeckSpreadTransform {
  translateX: number;
  translateY: number;
  scale: number;
  rotateDeg: number;
  opacity: number;
}

export interface RadialWipeOrigin {
  oxPct: number;
  oyPct: number;
  maxRadiusPx: number;
}

export interface SplitVietnameseWord {
  word: string;
  chars: string[];
}

/**
 * Holds each stop steady in `[0, holdUntil]` so viewers can read/absorb the scene,
 * then smoothsteps from `0` to `1` across `(holdUntil, 1]`.
 */
export function applyStopPlateau(localT: number, holdUntil = 0.22): number {
  if (!Number.isFinite(localT) || localT <= 0) return 0;
  if (localT >= 1) return 1;
  const clampedHold = Math.max(0, Math.min(0.6, holdUntil));
  if (localT <= clampedHold) return 0;
  const x = Math.max(0, Math.min(1, (localT - clampedHold) / Math.max(1e-6, 1 - clampedHold)));
  return Number((x * x * (3 - 2 * x)).toFixed(5));
}

/**
 * Damped pendulum integrator (`va += (-k * a - c * va + push) * dt`) with auto-sleep
 * settlement detection so idle frames consume 0% CPU.
 */
export function stepPendulum(
  angle: number,
  velocity: number,
  push: number,
  dt: number,
  stiffness = 9,
  damping = 1.4,
  maxAngle = 0.55,
): PendulumStepResult {
  const safeDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 1 / 60, 0), 0.05);
  const safePush = Number.isFinite(push) ? push : 0;
  const nextVelocity = velocity + (-stiffness * angle - damping * velocity + safePush) * safeDt;
  const rawAngle = angle + nextVelocity * safeDt;
  const clampedAngle = Math.max(-maxAngle, Math.min(maxAngle, rawAngle));

  if (
    Math.abs(safePush) < 1e-4 &&
    Math.abs(clampedAngle) < 0.001 &&
    Math.abs(nextVelocity) < 0.002
  ) {
    return { angle: 0, velocity: 0, settled: true };
  }

  return {
    angle: Number(clampedAngle.toFixed(5)),
    velocity: Number(nextVelocity.toFixed(5)),
    settled: false,
  };
}

/**
 * Fans background stacked cards (`layerDepth = 1` middle, `2` back) outward
 * in response to horizontal drag and pointer-wind sway.
 */
export function computeDeckSpread(
  layerDepth: 1 | 2,
  dragRatio: number,
  swayDeg: number,
): DeckSpreadTransform {
  const clampedDrag = Math.max(-1, Math.min(1, Number.isFinite(dragRatio) ? dragRatio : 0));
  const safeSway = Math.max(-12, Math.min(12, Number.isFinite(swayDeg) ? swayDeg : 0));

  const baseY = layerDepth === 1 ? -6 : -14;
  const baseScale = layerDepth === 1 ? 0.968 : 0.934;
  const baseRotate = layerDepth === 1 ? -1.1 : 1.4;
  const baseOpacity = layerDepth === 1 ? 0.88 : 0.72;

  const activeLift = Math.min(1, Math.abs(clampedDrag) + Math.abs(safeSway) / 10);
  const translateX = Number((-clampedDrag * 14 * layerDepth - safeSway * 0.85 * layerDepth).toFixed(2));
  const translateY = Number((baseY - activeLift * 3 * layerDepth).toFixed(2));
  const scale = Number((baseScale + activeLift * 0.01 * layerDepth).toFixed(4));
  const rotateDeg = Number(
    (baseRotate - clampedDrag * (layerDepth === 1 ? 2.6 : 6.4) - safeSway * 0.4 * layerDepth).toFixed(2),
  );
  const opacity = Number(Math.min(0.96, baseOpacity + activeLift * 0.06).toFixed(3));

  return { translateX, translateY, scale, rotateDeg, opacity };
}

/**
 * Computes percentage origin `(oxPct, oyPct)` and full-bleed shockwave radius
 * for circular `clip-path` wipes and dual SVG ripple rings.
 */
export function computeRadialWipeOrigin(
  clientX: number | null | undefined,
  clientY: number | null | undefined,
  stageLeft: number,
  stageTop: number,
  stageWidth: number,
  stageHeight: number,
): RadialWipeOrigin {
  const w = Math.max(1, stageWidth);
  const h = Math.max(1, stageHeight);

  let oxPct = 50;
  let oyPct = 50;
  if (
    typeof clientX === "number" &&
    typeof clientY === "number" &&
    Number.isFinite(clientX) &&
    Number.isFinite(clientY)
  ) {
    oxPct = Math.round(Math.max(8, Math.min(92, ((clientX - stageLeft) / w) * 100)) * 10) / 10;
    oyPct = Math.round(Math.max(8, Math.min(92, ((clientY - stageTop) / h) * 100)) * 10) / 10;
  }

  const oxPx = (oxPct / 100) * w;
  const oyPx = (oyPct / 100) * h;
  const maxRadiusPx = Math.ceil(
    Math.max(w * 1.2, Math.hypot(Math.max(oxPx, w - oxPx), Math.max(oyPx, h - oyPx)) * 1.15),
  );

  return { oxPct, oyPct, maxRadiusPx };
}

/**
 * Smooth `expo.inOut` iris hole radius from `0` to full viewport diagonal coverage.
 */
export function computeIrisMaskRadius(
  progress: number,
  viewportWidth: number,
  viewportHeight: number,
): number {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  if (p <= 0) return 0;
  const eased =
    p >= 1
      ? 1
      : p < 0.5
        ? Math.pow(2, 20 * p - 10) / 2
        : (2 - Math.pow(2, -20 * p + 10)) / 2;
  const maxR = Math.hypot(Math.max(320, viewportWidth), Math.max(320, viewportHeight)) * 0.65;
  return Number((eased * maxR).toFixed(2));
}

/**
 * Splits Vietnamese display text into words and NFC-normalized characters
 * so combined diacritics (`ộ`, `ắ`, `ữ`, `ệ`) never detach from base vowels.
 */
export function splitVietnameseWordsNFC(text: string): SplitVietnameseWord[] {
  const normalized = (text || "").normalize("NFC").trim();
  if (!normalized) return [];
  return normalized
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({
      word,
      chars: Array.from(word),
    }));
}
