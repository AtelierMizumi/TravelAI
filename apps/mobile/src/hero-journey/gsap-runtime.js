/* =====================================================================
   GSAP + SCROLLTRIGGER SINGLETON  — nạp duy nhất 1 lần cho toàn trang
   Cấu hình ignoreMobileResize + normalizeScroll cho mobile mượt ổn định.
   ===================================================================== */
import gsapPkg from './vendor/gsap.min.js';
import stPkg from './vendor/ScrollTrigger.min.js';

export const gsap = gsapPkg.gsap || gsapPkg.default || gsapPkg;
export const ScrollTrigger = stPkg.ScrollTrigger || stPkg.default || stPkg;

let registered = false;
export function ensureGsapRegistered() {
  if (!registered && typeof window !== 'undefined') {
    gsap.ticker.lagSmoothing(0);
    const hasDom =
      typeof document !== 'undefined' &&
      Boolean(document.documentElement) &&
      typeof window.getComputedStyle === 'function';
    if (hasDom) {
      gsap.registerPlugin(ScrollTrigger);
      if (typeof ScrollTrigger.config === 'function') {
        ScrollTrigger.config({ ignoreMobileResize: true });
      }
      if (typeof ScrollTrigger.normalizeScroll === 'function') {
        ScrollTrigger.normalizeScroll({ allowNestedScroll: true });
      }
    }
    registered = true;
  }
  return { gsap, ScrollTrigger };
}
