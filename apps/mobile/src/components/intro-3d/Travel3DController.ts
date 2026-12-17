export type IntroPhaseId = "opening" | "exploration" | "transition" | "reveal";

export interface IntroCameraState {
  phase: IntroPhaseId;
  progress: number;
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  stageScale: number;
  stageRadius: number;
  overlayOpacity: number;
  captionIndex: number;
}

export interface IntroCaption {
  phase: IntroPhaseId;
  eyebrow: string;
  title: string;
  subtitle: string;
}

export const INTRO_CAPTIONS: IntroCaption[] = [
  {
    phase: "opening",
    eyebrow: "TRAVELAI · VIỆT NAM",
    title: "Bước vào kỳ quan Việt Nam",
    subtitle: "Vịnh biển, núi đá vôi và ánh đèn di sản trong không gian 3D sống động.",
  },
  {
    phase: "exploration",
    eyebrow: "KHÁM PHÁ CHIỀU SÂU",
    title: "Từ Vịnh Kỳ Quan đến Phố Cổ Đèn Lồng",
    subtitle: "Nhận diện địa danh AI, lịch trình cá nhân hóa và đặt tour chỉ trong một chạm.",
  },
  {
    phase: "transition",
    eyebrow: "SẴN SÀNG KHỞI HÀNH",
    title: "Hành trình thông minh bắt đầu từ đây",
    subtitle: "Tiếp tục cuộn để bước vào trang chủ TravelAI.",
  },
];

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function resolveIntroPhase(progress: number): IntroPhaseId {
  const p = clamp01(progress);
  if (p < 0.25) return "opening";
  if (p < 0.68) return "exploration";
  if (p < 0.92) return "transition";
  return "reveal";
}

/**
 * Computes scroll-driven camera & stage transition state across the 4 unified
 * TravelAI 3D Intro phases: Opening -> Exploration -> Transition -> Reveal.
 */
export function evaluateIntroTimeline(
  rawProgress: number,
  pointerX = 0,
  pointerY = 0,
  reducedMotion = false,
): IntroCameraState {
  const p = clamp01(rawProgress);
  const phase = resolveIntroPhase(p);

  // Keyframe waypoints along the Vietnamese bay & lantern pavilion flight path
  const px = reducedMotion ? 0 : Math.max(-1, Math.min(1, pointerX));
  const py = reducedMotion ? 0 : Math.max(-1, Math.min(1, pointerY));

  let camX: number;
  let camY: number;
  let camZ: number;
  let targetX: number;
  let targetY: number;
  let targetZ: number;
  let fov: number;

  if (p < 0.35) {
    const t = smoothstep(0, 0.35, p);
    camX = lerp(0, 3.8, t);
    camY = lerp(8.5, 5.2, t);
    camZ = lerp(34, 19.5, t);
    targetX = lerp(0, 1.2, t);
    targetY = lerp(3.4, 2.6, t);
    targetZ = lerp(0, -6, t);
    fov = lerp(52, 47, t);
  } else if (p < 0.72) {
    const t = smoothstep(0.35, 0.72, p);
    camX = lerp(3.8, -4.2, t);
    camY = lerp(5.2, 4.4, t);
    camZ = lerp(19.5, 5.5, t);
    targetX = lerp(1.2, -0.8, t);
    targetY = lerp(2.6, 3.1, t);
    targetZ = lerp(-6, -18, t);
    fov = lerp(47, 44, t);
  } else {
    const t = smoothstep(0.72, 1.0, p);
    camX = lerp(-4.2, 0, t);
    camY = lerp(4.4, 13.5, t);
    camZ = lerp(5.5, -4.5, t);
    targetX = lerp(-0.8, 0, t);
    targetY = lerp(3.1, 6.2, t);
    targetZ = lerp(-18, -32, t);
    fov = lerp(44, 56, t);
  }

  // Subtle camera parallax only (never wobbles text/UI)
  camX += px * 1.15;
  camY += -py * 0.55;

  const transT = smoothstep(0.72, 0.98, p);
  const stageScale = reducedMotion ? 1 : Number(lerp(1, 0.94, transT).toFixed(4));
  const stageRadius = reducedMotion ? 0 : Math.round(lerp(0, 28, transT));
  const overlayOpacity = Number((1 - smoothstep(0.84, 0.98, p)).toFixed(3));
  const captionIndex = p < 0.30 ? 0 : p < 0.68 ? 1 : 2;

  return {
    phase,
    progress: p,
    position: [camX, camY, camZ],
    lookAt: [targetX, targetY, targetZ],
    fov,
    stageScale,
    stageRadius,
    overlayOpacity,
    captionIndex,
  };
}

export function computeScrollProgress(
  scrollTop: number,
  runwayTop: number,
  runwayHeight: number,
  viewportHeight: number,
): number {
  const scrollable = Math.max(1, runwayHeight - viewportHeight);
  return clamp01((scrollTop - runwayTop) / scrollable);
}
