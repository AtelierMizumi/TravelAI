import { useSyncExternalStore } from "react";

type ScrollHandler = (targetId: string) => void;

let overHero = false;
let scrollHandler: ScrollHandler | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

export function setHeroOverlayActive(active: boolean) {
  if (overHero === active) return;
  overHero = active;
  emit();
}

export function useHeroOverlayActive(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => overHero,
    () => false,
  );
}

export function registerHomepageScrollHandler(fn: ScrollHandler | null) {
  scrollHandler = fn;
}

export function scrollToHomepageSection(targetId: string): boolean {
  if (!scrollHandler) return false;
  scrollHandler(targetId);
  return true;
}
