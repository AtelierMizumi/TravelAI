/* =====================================================================
   ADAPTIVE QUALITY PROFILE & LIVE FPS MONITOR
   Tự phân cấp high | medium | low và tự hạ 1 bậc nếu FPS < 40 trong 2 giây.
   ===================================================================== */
import { isReducedMotion } from './utils.js';

export const QUALITY_CONFIG = {
  high: {
    tier: 'high',
    maxPixelRatio: 1.5,
    shadowPlanes: true,
    parallaxLayers: 3,
    maxPetals: 46,
    allowBlur: true,
    allowRadialWipe: true,
    allowWebGL: true
  },
  medium: {
    tier: 'medium',
    maxPixelRatio: 1.25,
    shadowPlanes: false,
    parallaxLayers: 2,
    maxPetals: 20,
    allowBlur: false,
    allowRadialWipe: false,
    allowWebGL: true
  },
  low: {
    tier: 'low',
    maxPixelRatio: 1,
    shadowPlanes: false,
    parallaxLayers: 1,
    maxPetals: 0,
    allowBlur: false,
    allowRadialWipe: false,
    allowWebGL: false
  }
};

export function getQualitySpec(tier) {
  return QUALITY_CONFIG[tier] || QUALITY_CONFIG.medium;
}

const SESSION_DOWNGRADE_KEY = 'travelai_hj_quality_cap_v1';

export function resolveInitialQualityProfile({
  search = typeof window !== 'undefined' ? window.location.search : '',
  width = typeof window !== 'undefined' ? window.innerWidth : 1280,
  cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4,
  memory = typeof navigator !== 'undefined' ? navigator.deviceMemory || 8 : 8,
  saveData = typeof navigator !== 'undefined' ? Boolean(navigator.connection?.saveData) : false,
  reducedMotion = isReducedMotion()
} = {}) {
  const params = new URLSearchParams(search || '');
  const override = (params.get('quality') || '').trim().toLowerCase();
  if (override === 'low' || override === 'medium' || override === 'high') {
    return getQualitySpec(override);
  }
  if (params.get('flat') === '1' || reducedMotion || saveData) {
    return getQualitySpec('low');
  }

  let tier = 'high';
  if (cores <= 2 || memory <= 2) {
    tier = 'low';
  } else if (width < 768 || cores <= 4 || memory <= 4) {
    tier = 'medium';
  }

  // Respect monotonic downgrade already triggered earlier in this session
  try {
    const capped = window.sessionStorage?.getItem(SESSION_DOWNGRADE_KEY);
    if (capped === 'low') tier = 'low';
    else if (capped === 'medium' && tier === 'high') tier = 'medium';
  } catch {
    // ignore storage failures
  }

  return getQualitySpec(tier);
}

export function createFpsMonitor(initialTier, onDowngrade) {
  let tier = initialTier || 'high';
  const deltas = [];
  let lowSince = 0;

  return {
    get tier() { return tier; },
    sample(nowMs, dtSec) {
      if (tier === 'low') return;
      if (!Number.isFinite(dtSec) || dtSec <= 0 || dtSec > 0.5) return;
      deltas.push(dtSec);
      if (deltas.length > 60) deltas.shift();
      if (deltas.length < 20) return;

      const avgDt = deltas.reduce((s, v) => s + v, 0) / deltas.length;
      const fps = 1 / Math.max(0.001, avgDt);
      if (fps < 40) {
        if (!lowSince) lowSince = nowMs;
        if (nowMs - lowSince >= 2000) {
          tier = tier === 'high' ? 'medium' : 'low';
          lowSince = 0;
          deltas.length = 0;
          try {
            window.sessionStorage?.setItem(SESSION_DOWNGRADE_KEY, tier);
          } catch {}
          onDowngrade && onDowngrade(getQualitySpec(tier));
        }
      } else {
        lowSince = 0;
      }
    },
    resetWindow() {
      lowSince = 0;
      deltas.length = 0;
    }
  };
}
