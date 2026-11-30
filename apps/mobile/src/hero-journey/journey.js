/* =====================================================================
   PINNED MULTI-DESTINATION SCROLL JOURNEY (adapted from hero-journey journey.js)
   - One ScrollTrigger pin over the hero stage; destination changes are
     delegated to the shared destination-frames controller (setStage)
   - Plateau dwell for the progress thread, scroll velocity feeds the
     frames3d pendulum (setScrollPush -> stepPendulum)
   - Arrow-key navigation + deep-link settle lock; full cleanup in destroy()
   ===================================================================== */
import { ensureGsapRegistered } from './gsap-runtime.js';
import { $ } from './utils.js';
import {
  heldProgress,
  journeyScrollLength,
  keyToStageDelta,
  stageIndexFromProgress,
  stagePosition
} from './journey-math.js';

function defaultCreateScrollTrigger(options) {
  if (typeof document === 'undefined' || !document.documentElement) return null;
  const { ScrollTrigger } = ensureGsapRegistered();
  return typeof ScrollTrigger?.create === 'function' ? ScrollTrigger.create(options) : null;
}

function readScrollY(scroller) {
  if (scroller && scroller !== window && typeof scroller.scrollTop === 'number') return scroller.scrollTop;
  return typeof window !== 'undefined' ? window.scrollY || 0 : 0;
}

function defaultScrollTo(scroller, y, { immediate = false } = {}) {
  const target = scroller && scroller !== window ? scroller : window;
  if (typeof target?.scrollTo === 'function') {
    target.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
  }
}

export function createJourney({
  root,
  scroller = null,
  destinations = [],
  initialIndex = 0,
  frames = null,
  thread = null,
  listenKeyboard = true,
  setStage = () => {},
  onHeroActiveChange = () => {},
  onFinish = () => {},
  createScrollTrigger = defaultCreateScrollTrigger,
  scrollTo = (y, opts) => defaultScrollTo(scroller, y, opts)
} = {}) {
  const N = Math.max(1, destinations.length);
  const pinEl = $('.hj-stage', root) || root;
  let idx = Math.max(0, Math.min(N - 1, initialIndex | 0));
  let lastVel = 0;
  let finishedOnce = false;
  let destroyed = false;
  let settledInitial = idx <= 0;

  function goToStage(i, { emit = true } = {}) {
    const next = Math.max(0, Math.min(N - 1, i | 0));
    if (next === idx && emit) return;
    idx = next;
    thread?.setActive(next);
    if (emit) setStage(next);
  }

  const st = createScrollTrigger({
    scroller: scroller || window,
    trigger: pinEl,
    start: 'top top',
    end: () => '+=' + journeyScrollLength(N, typeof window !== 'undefined' ? window.innerHeight : 800),
    pin: true,
    onUpdate: (s) => {
      if (destroyed) return;
      const vel = (typeof s.getVelocity === 'function' ? s.getVelocity() : 0) / 320;
      frames?.setScrollPush?.(vel - lastVel);
      lastVel = vel;
      thread?.set(heldProgress(s.progress, N));

      const curY = readScrollY(scroller);
      if (!settledInitial) {
        if (curY >= 4) settledInitial = true;
        else return;
      }
      goToStage(curY < 4 ? 0 : stageIndexFromProgress(s.progress, N));
    },
    onEnter: () => onHeroActiveChange(true),
    onEnterBack: () => onHeroActiveChange(true),
    onLeave: () => {
      onHeroActiveChange(false);
      if (!finishedOnce) {
        finishedOnce = true;
        onFinish();
      }
    },
    onRefresh: () => thread?.build()
  });

  function posOf(i) {
    if (!st) return 0;
    return stagePosition(i, N, st.start || 0, st.end || 0);
  }

  function scrollToStage(i, { immediate = false } = {}) {
    if (destroyed) return;
    const target = Math.max(0, Math.min(N - 1, i | 0));
    if (st) {
      scrollTo(posOf(target), { immediate });
    } else {
      goToStage(target);
    }
  }

  const handleKeyDown = (e) => {
    if (destroyed || root?.classList?.contains?.('hj-is-loading')) return;
    if (st && st.isActive === false) return;
    const tag = typeof document !== 'undefined' ? document.activeElement?.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const delta = keyToStageDelta(e.key);
    if (!delta) return;
    const target = idx + delta;
    if (target < 0 || target > N - 1) return;
    e.preventDefault?.();
    scrollToStage(target);
  };
  if (listenKeyboard) {
    window.addEventListener('keydown', handleKeyDown);
  }

  thread?.setActive(idx);
  thread?.set(N > 1 ? idx / (N - 1) : 0);
  if (idx > 0) scrollToStage(idx, { immediate: true });

  return {
    st,
    posOf,
    scrollToStage,
    handleKeyDown,
    get index() {
      return idx;
    },
    get pinned() {
      return Boolean(st);
    },
    lockInitial() {
      settledInitial = false;
    },
    unlockInitial() {
      settledInitial = true;
    },
    syncIndex(i) {
      goToStage(i, { emit: false });
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (listenKeyboard) {
        window.removeEventListener('keydown', handleKeyDown);
      }
      st?.kill?.();
    }
  };
}
