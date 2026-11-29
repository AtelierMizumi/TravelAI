/* =====================================================================
   HERO INTRO & LAYOUT EFFECTS (reused from hero-journey)
   - SVG progress ring + monogram + radial-gradient circular hole reveal
   - Pointer-lit display title layer (.hj-title-lit --mx/--my + sweep)
   - Ken Burns background zoom & prefers-reduced-motion support
   ===================================================================== */
import { ensureGsapRegistered } from './gsap-runtime.js';
import { TRIP } from './data.js';
import { $, $$, escapeHtml, isReducedMotion } from './utils.js';

export const INTRO_SESSION_KEY = 'travelai_hj_intro_seen_v1';

export function shouldSkipIntro({
  mode = 'hero',
  search = typeof window !== 'undefined' ? window.location?.search || '' : '',
  deepLink = null,
  storage = typeof window !== 'undefined' ? window.sessionStorage : null
} = {}) {
  if (mode === 'page') return true;
  if (deepLink) return true;
  try {
    const params = new URLSearchParams(search);
    if (params.get('skipIntro') === '1') return true;
  } catch {
    // ignore malformed query string
  }
  try {
    if (storage?.getItem?.(INTRO_SESSION_KEY) === '1') return true;
  } catch {
    // storage unavailable
  }
  return false;
}

export function buildIntroMarkup(trip = TRIP) {
  const mono = Array.isArray(trip?.mono) && trip.mono.length >= 2 ? trip.mono : ['T', 'A'];
  const line = trip?.introLine || 'Hành trình khám phá Việt Nam';
  return `
    <div class="hj-intro" aria-hidden="true">
      <svg class="hj-intro__ring" viewBox="0 0 200 200"><circle cx="100" cy="100" r="92"/></svg>
      <div class="hj-intro__mono"><span>${escapeHtml(mono[0])}</span><i>·</i><span>${escapeHtml(mono[1])}</span></div>
      <p class="hj-intro__line">${escapeHtml(line)}</p>
    </div>
  `;
}

export function buildCircularHoleMask(radiusPx) {
  const r = Math.max(0, Number(radiusPx) || 0);
  return `radial-gradient(circle at 50% 50%, transparent ${r}px, #000 ${r + 1.5}px)`;
}

export function createHeroGlow(titleEl, litEl) {
  const { gsap } = ensureGsapRegistered();
  return {
    spot(x, y) {
      if (!titleEl || !litEl) return;
      const r = titleEl.getBoundingClientRect();
      litEl.style.setProperty('--mx', `${x - r.left}px`);
      litEl.style.setProperty('--my', `${y - r.top}px`);
    },
    sweep(duration = 1.2) {
      return new Promise((resolve) => {
        if (!titleEl || !litEl || isReducedMotion()) {
          resolve();
          return;
        }
        const r = titleEl.getBoundingClientRect();
        const o = { x: r.left };
        gsap.to(o, {
          x: r.right,
          duration,
          ease: 'sine.inOut',
          onUpdate: () => {
            litEl.style.setProperty('--mx', `${o.x - r.left}px`);
            litEl.style.setProperty('--my', `${r.height / 2}px`);
          },
          onComplete: resolve
        });
      });
    }
  };
}

export function createKenBurnsController(bgEl, { reduceMotion = isReducedMotion() } = {}) {
  const { gsap } = ensureGsapRegistered();
  let tween = null;

  function start() {
    if (!bgEl || reduceMotion) return;
    tween?.kill();
    bgEl.classList?.add('hj-bg--kenburns');
    const isDomElement = typeof Element !== 'undefined' && bgEl instanceof Element;
    if (isDomElement) {
      tween = gsap.fromTo(
        bgEl,
        { scale: 1.0, xPercent: 0, yPercent: 0 },
        {
          scale: 1.08,
          xPercent: -1.4,
          yPercent: -0.9,
          duration: 18,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true
        }
      );
      return;
    }

    const proxy = { scale: 1.0, xPercent: 0, yPercent: 0 };
    tween = gsap.fromTo(
      proxy,
      { scale: 1.0, xPercent: 0, yPercent: 0 },
      {
        scale: 1.08,
        xPercent: -1.4,
        yPercent: -0.9,
        duration: 18,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        onUpdate: () => {
          if (bgEl.style) {
            bgEl.style.transform = `translate3d(${proxy.xPercent}%, ${proxy.yPercent}%, 0) scale(${proxy.scale})`;
          }
        }
      }
    );
  }

  function stop() {
    tween?.kill();
    tween = null;
    bgEl?.classList?.remove('hj-bg--kenburns');
  }

  return {
    start,
    stop,
    get isRunning() {
      return Boolean(tween);
    },
    destroy: stop
  };
}

export function playCircularReveal({
  root,
  petals = null,
  reduceMotion = isReducedMotion(),
  storage = typeof window !== 'undefined' ? window.sessionStorage : null,
  onComplete = () => {}
}) {
  const intro = $('.hj-intro', root);
  if (!intro) {
    root?.classList?.remove('hj-is-loading');
    onComplete();
    return { kill() {} };
  }

  const { gsap } = ensureGsapRegistered();
  let cancelled = false;

  const finish = () => {
    if (cancelled) return;
    try {
      storage?.setItem?.(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage failure
    }
    intro.remove();
    root?.classList?.remove('hj-is-loading');
    onComplete();
  };

  if (reduceMotion) {
    const holeRadius = Math.hypot(window.innerWidth || 1280, window.innerHeight || 720) * 0.62;
    const mask = buildCircularHoleMask(holeRadius);
    intro.style.webkitMaskImage = mask;
    intro.style.maskImage = mask;
    finish();
    return {
      kill() {
        cancelled = true;
      }
    };
  }

  const hole = { r: 0 };
  const ringCircle = $('.hj-intro__ring circle', intro);
  const ringSvg = $('.hj-intro__ring', intro);
  const monoParts = $$('.hj-intro__mono > *', intro);
  const monoEl = $('.hj-intro__mono', intro);
  const lineEl = $('.hj-intro__line', intro);
  const baseChars = $$('.hj-title-base .hj-ch', root);
  const litChars = $$('.hj-title-lit .hj-ch', root);
  const revealItems = $$('.hj-kicker, .hj-sub, .hj-hint, .hj-scroll, .hj-stage-nav', root);

  const tl = gsap.timeline();
  if (ringCircle) {
    tl.to(ringCircle, { strokeDashoffset: 0, duration: 1.05, ease: 'power2.inOut' });
  }
  if (monoParts.length) {
    tl.to(monoParts, { opacity: 1, y: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out' }, '-=.5');
  }
  if (lineEl) {
    tl.to(lineEl, { opacity: 1, duration: 0.45 }, '-=.3');
  }
  const fadeTargets = [monoEl, lineEl].filter(Boolean);
  if (fadeTargets.length) {
    tl.to(fadeTargets, { opacity: 0, scale: 0.92, duration: 0.4, ease: 'power2.in' }, '+=.2');
  }
  tl.add(() => {
    if (!cancelled) {
      petals?.burst((window.innerWidth || 1280) / 2, (window.innerHeight || 720) / 2, 34, 1.0);
    }
  });
  tl.to(
    hole,
    {
      r: Math.hypot(window.innerWidth || 1280, window.innerHeight || 720) * 0.62,
      duration: 1.18,
      ease: 'expo.inOut',
      onUpdate: () => {
        const m = buildCircularHoleMask(hole.r);
        intro.style.webkitMaskImage = m;
        intro.style.maskImage = m;
      }
    },
    '-=.12'
  );
  if (ringSvg) {
    tl.to(ringSvg, { scale: 6.5, opacity: 0, duration: 1.18, ease: 'expo.inOut' }, '<');
  }
  if (baseChars.length) {
    tl.from(baseChars, { yPercent: 100, opacity: 0, rotate: 5, duration: 0.95, stagger: 0.04, ease: 'expo.out' }, '<0.2');
  }
  if (litChars.length) {
    tl.from(litChars, { yPercent: 100, opacity: 0, rotate: 5, duration: 0.95, stagger: 0.04, ease: 'expo.out' }, '<');
  }
  if (revealItems.length) {
    tl.from(revealItems, { opacity: 0, y: 16, duration: 0.65, stagger: 0.04, ease: 'power3.out' }, '-=0.6');
  }
  tl.add(finish, '>');

  return {
    kill() {
      cancelled = true;
      tl.kill();
    }
  };
}
