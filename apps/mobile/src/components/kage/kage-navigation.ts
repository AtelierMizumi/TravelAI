export const KAGE_SWIPE_COOLDOWN_MS = 650;

export interface TouchSwipeInput {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  elapsedMs: number;
  lastTransitionAt: number;
  nowMs: number;
}

export function clampChapterIndex(index: number, totalChapters: number): number {
  if (totalChapters <= 0) return 0;
  return Math.max(0, Math.min(totalChapters - 1, Math.trunc(index)));
}

export function evaluateTouchSwipe(input: TouchSwipeInput): -1 | 0 | 1 {
  const { startX, startY, endX, endY, elapsedMs, lastTransitionAt, nowMs } = input;
  if (nowMs - lastTransitionAt < KAGE_SWIPE_COOLDOWN_MS) return 0;
  if (elapsedMs <= 0 || elapsedMs > 450) return 0;

  const dx = endX - startX;
  const dy = endY - startY;
  if (Math.abs(dy) < 60 || Math.abs(dy) < Math.abs(dx) * 1.4) {
    return 0;
  }

  return dy < 0 ? 1 : -1;
}

export function mapNavigationKeyToDelta(key: string): -1 | 0 | 1 {
  if (key === "PageDown" || key === "ArrowDown") return 1;
  if (key === "PageUp" || key === "ArrowUp") return -1;
  return 0;
}

export function detectWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}
