/* =====================================================================
   AUTO SHOWCASE TOUR (?auto=1) — reused from hero-journey tour.js
   Walks every destination, presents a landmark / dish, and cancels on
   any user interaction (wheel, touch, key, pointer) or destroy().
   ===================================================================== */
import { $, wait as defaultWait } from './utils.js';

export const TOUR_STOP_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
const STOPPED = Symbol('tour-stopped');

export function createTour({
  root,
  journey,
  destinations = [],
  selectLandmark = () => {},
  selectDish = () => {},
  dismissSelection = () => {},
  heroGlow = null,
  onFinish = () => {},
  wait = defaultWait,
  dwellMs = { hold: 1500, present: 1900, gap: 450 }
} = {}) {
  let running = false;
  let runId = 0;
  let listenTimer = 0;

  function stop() {
    if (!running) return;
    running = false;
    runId++;
    clearTimeout(listenTimer);
    root?.classList?.remove('hj-is-auto');
    TOUR_STOP_EVENTS.forEach((k) => window.removeEventListener(k, stop, true));
    dismissSelection();
  }

  async function start() {
    if (running || root?.classList?.contains('hj-is-loading')) return false;
    running = true;
    const id = ++runId;
    const alive = () => running && id === runId;
    const step = async (p) => {
      const v = await p;
      if (!alive()) throw STOPPED;
      return v;
    };

    root?.classList?.add('hj-is-auto');
    listenTimer = setTimeout(() => {
      if (alive()) TOUR_STOP_EVENTS.forEach((k) => window.addEventListener(k, stop, true));
    }, 400);

    try {
      dismissSelection();
      journey?.scrollToStage(0);
      if (heroGlow?.sweep) await step(heroGlow.sweep(1.4));
      for (let i = 0; i < destinations.length; i++) {
        if (i > 0) journey?.scrollToStage(i);
        await step(wait(dwellMs.hold));
        if (i % 2 === 1) selectDish(0);
        else selectLandmark(0);
        await step(wait(dwellMs.present));
        dismissSelection();
        await step(wait(dwellMs.gap));
      }
      onFinish();
      stop();
      return true;
    } catch (e) {
      if (e !== STOPPED) stop();
      return false;
    }
  }

  const btn = $('.hj-autoplay', root);
  const onClick = (e) => {
    e.stopPropagation?.();
    void start();
  };
  btn?.addEventListener('click', onClick);

  return {
    start,
    stop,
    get running() {
      return running;
    },
    destroy() {
      stop();
      btn?.removeEventListener('click', onClick);
    }
  };
}
