/* =====================================================================
   HÀNH TRÌNH QUA CÁC ĐIỂM ĐẾN  (ghim trên container scroller + hàm destroy)
   - Chỉ animate transform và opacity (không filter: blur() động)
   - Hỗ trợ qualitySpec: radial clip-path wipe ở high, cross-fade opacity+scale ở medium/low
   ===================================================================== */
import { gsap, ScrollTrigger } from './gsap-runtime.js';
import { applyImageSource, preloadStagePrimary } from './images.js';
import { $, $$, splitChars, isReducedMotion } from './utils.js';

export const plateau = f => {
  const i = Math.floor(f), x = Math.min(1, Math.max(0, (f - i - 0.22) / 0.56));
  return i + x * x * (3 - 2 * x);
};

export function createJourney({
  root,
  scroller,
  destinations: D,
  initialIndex = 0,
  qualitySpec = { allowRadialWipe: true, parallaxLayers: 3 },
  lenis,
  petals,
  frames,
  leftMobile,
  rightMobile,
  thread,
  onHeroActiveChange = () => {},
  onDestChange = () => {},
  onFinish = () => {},
  onDismissCard = () => {}
}) {
  const reduceMotion = isReducedMotion();
  const journeyEl = $('.hj-journey', root);
  const stage = $('.hj-stage', root);
  const bgWrap = $('.hj-bgwrap', root);
  const bgImg = $('.hj-bg-main', root);
  const wipeWrap = $('.hj-wipe', root);
  const wipeImg = $('.hj-bg-wipe', root);
  const ring = $('.hj-ring-c', root), ringGlow = $('.hj-ring-g', root);
  const titleWrap = $('.hj-title', root);
  const titleBase = $('.hj-title-base', root), titleLit = $('.hj-title-lit', root);
  const regionEl = $('.hj-region', root), lineEl = $('.hj-line', root);
  const pxClouds = $('.hj-px--clouds', root), pxMist = $('.hj-px--mist', root), pxLanterns = $('.hj-px--lanterns', root);

  const N = D.length;
  let idx = -1, tl = null, kenBurnsTween = null, lastScroll = 0, finishedOnce = false;
  let settlePreloadTimer = 0;
  let settledInitial = !initialIndex || initialIndex <= 0;

  function startKenBurns() {
    if (kenBurnsTween) kenBurnsTween.kill();
    if (reduceMotion) { gsap.set(bgImg, { scale: 1 }); return; }
    kenBurnsTween = gsap.fromTo(
      bgImg,
      { scale: 1 },
      { scale: 1.07, duration: 20, ease: 'sine.inOut', repeat: -1, yoyo: true }
    );
  }

  function setTitleText(text) {
    titleBase.textContent = text;
    titleLit.textContent = text;
    const baseChars = splitChars(titleBase);
    const litChars = splitChars(titleLit);
    titleLit.removeAttribute('aria-label');
    titleLit.setAttribute('aria-hidden', 'true');
    return [...baseChars, ...litChars];
  }

  function scheduleNextStagePreload(curIdx) {
    clearTimeout(settlePreloadTimer);
    const nextDest = D[curIdx + 1];
    if (!nextDest) return;
    settlePreloadTimer = setTimeout(() => {
      preloadStagePrimary(nextDest);
    }, 650);
  }

  function setDest(i, instant = false) {
    if (i === idx || !D[i]) return;
    const d = D[i], first = idx < 0;
    idx = i;
    onDismissCard();
    thread && thread.setActive(i);
    onDestChange(i, d);

    if (instant || first) {
      if (tl) { tl.kill(); tl = null; }
      applyImageSource(bgImg, d.bg, { isBackground: true, eager: true });
      bgImg.alt = d.key;
      stage.style.setProperty('--accent', d.accent || 'var(--color-accent)');
      stage.style.setProperty('--hj-accent', d.accent || 'var(--color-accent)');
      regionEl.textContent = d.region;
      lineEl.textContent = d.line;
      setTitleText(d.key.toUpperCase());
      if (!first) {
        frames.dropIn(d.landmarks, d.dishes);
        leftMobile && leftMobile.dropIn(d.landmarks);
        rightMobile && rightMobile.dropIn(d.dishes);
      }
      thread && thread.set(N > 1 ? i / (N - 1) : 0);
      preloadStagePrimary(d);
      scheduleNextStagePreload(i);
      startKenBurns();
      return;
    }

    const tr = titleWrap.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const ox = tr.left + tr.width / 2 - sr.left;
    const oy = tr.top + tr.height / 2 - sr.top;
    const at = `${((ox / Math.max(1, sr.width)) * 100).toFixed(1)}% ${((oy / Math.max(1, sr.height)) * 100).toFixed(1)}%`;

    if (tl) tl.progress(1).kill();
    if (kenBurnsTween) kenBurnsTween.kill();
    gsap.killTweensOf([wipeWrap, wipeImg, bgImg, ring, ringGlow, regionEl, lineEl, pxClouds, pxMist, pxLanterns]);

    applyImageSource(wipeImg, d.bg, { isBackground: true, eager: true });
    wipeImg.alt = d.key;

    frames.flyOut();
    leftMobile && leftMobile.flyOut();
    rightMobile && rightMobile.flyOut();

    const oldChars = $$('.hj-ch', titleWrap);
    const useRadialWipe = Boolean(qualitySpec.allowRadialWipe && !reduceMotion);

    tl = gsap.timeline()
      .fromTo(bgImg, { scale: 1.06 }, { scale: 1.18, duration: 0.85, ease: 'power2.inOut', immediateRender: false }, 0);

    if (useRadialWipe) {
      [ring, ringGlow].forEach(c => { c.setAttribute('cx', ox); c.setAttribute('cy', oy); });
      tl.fromTo(wipeWrap, { clipPath: `circle(0% at ${at})`, opacity: 1 }, { clipPath: `circle(150% at ${at})`, duration: 0.96, ease: 'expo.inOut', immediateRender: false }, 0)
        .fromTo([ring, ringGlow], { attr: { r: 6 }, opacity: 1 }, { attr: { r: Math.hypot(sr.width, sr.height) * 0.95 }, opacity: 0, duration: 1.05, ease: 'expo.inOut', immediateRender: false }, 0);
    } else {
      gsap.set(wipeWrap, { clipPath: 'none' });
      tl.fromTo(wipeWrap, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.65, ease: 'power2.out', immediateRender: false }, 0);
    }

    tl.fromTo(wipeImg, { scale: 1.0 }, { scale: 1.03, duration: 0.95, ease: 'power2.out', immediateRender: false }, 0)
      .add(() => {
        stage.style.setProperty('--accent', d.accent || 'var(--color-accent)');
        stage.style.setProperty('--hj-accent', d.accent || 'var(--color-accent)');
      }, 0.32)
      .to(oldChars, { yPercent: -60, opacity: 0, duration: 0.36, stagger: 0.012, ease: 'power2.in' }, 0)
      .to([regionEl, lineEl], { opacity: 0, y: -12, duration: 0.28, ease: 'power2.in' }, 0);

    if (qualitySpec.parallaxLayers >= 2) {
      tl.fromTo(pxClouds, { xPercent: -3, opacity: 0.35 }, { xPercent: 4, opacity: 0.7, yoyo: true, repeat: 1, duration: 0.55, ease: 'sine.inOut', immediateRender: false }, 0);
    }
    if (qualitySpec.parallaxLayers >= 3) {
      tl.fromTo(pxMist, { xPercent: 6, scale: 1 }, { xPercent: -6, scale: 1.06, yoyo: true, repeat: 1, duration: 0.55, ease: 'sine.inOut', immediateRender: false }, 0)
        .fromTo(pxLanterns, { yPercent: 8, xPercent: -8 }, { yPercent: -10, xPercent: 8, yoyo: true, repeat: 1, duration: 0.55, ease: 'sine.inOut', immediateRender: false }, 0);
    }

    tl.add(() => {
      frames.dropIn(d.landmarks, d.dishes);
      leftMobile && leftMobile.dropIn(d.landmarks);
      rightMobile && rightMobile.dropIn(d.dishes);

      setTitleText(d.key.toUpperCase());
      const baseNew = $$('.hj-ch', titleBase);
      const litNew = $$('.hj-ch', titleLit);
      baseNew.forEach((ch, k) => {
        const pair = [ch, litNew[k]].filter(Boolean);
        gsap.fromTo(
          pair,
          { yPercent: 75, opacity: 0, rotate: 4 },
          { yPercent: 0, opacity: 1, rotate: 0, duration: 0.8, delay: k * 0.035, ease: 'expo.out' }
        );
      });

      regionEl.textContent = d.region;
      lineEl.textContent = d.line;
      gsap.fromTo([regionEl, lineEl], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.65, stagger: 0.07, ease: 'power3.out' });
      petals && petals.burst(sr.left + ox, sr.top + oy, 30, 0.9);
      scheduleNextStagePreload(i);
    }, 0.44)
      .add(() => {
        applyImageSource(bgImg, d.bg, { isBackground: true, eager: true });
        bgImg.alt = d.key;
        gsap.set(bgImg, { scale: 1.03 });
        gsap.set(wipeWrap, useRadialWipe ? { clipPath: 'circle(0% at 50% 50%)' } : { opacity: 0 });
        startKenBurns();
      });
  }

  const startIdx = Math.max(0, Math.min(N - 1, initialIndex || 0));
  setDest(startIdx, true);
  if (startIdx > 0) {
    frames.dropIn(D[startIdx].landmarks, D[startIdx].dishes);
    leftMobile && leftMobile.dropIn(D[startIdx].landmarks);
    rightMobile && rightMobile.dropIn(D[startIdx].dishes);
  }
  onHeroActiveChange(true);

  const st = ScrollTrigger.create({
    scroller: scroller || window,
    trigger: journeyEl,
    start: 'top top',
    end: () => '+=' + window.innerHeight * Math.max(1, N - 1) * 0.7,
    pin: true,
    onUpdate: s => {
      const vel = s.getVelocity() / 320;
      const acc = vel - lastScroll;
      lastScroll = vel;
      frames.setScrollPush(acc);

      const held = N > 1 ? plateau(s.progress * (N - 1)) / (N - 1) : 0;
      thread && thread.set(held);

      gsap.set(bgWrap, { yPercent: (s.progress - 0.5) * -4 });
      if (qualitySpec.parallaxLayers >= 2 && pxClouds) gsap.set(pxClouds, { yPercent: s.progress * -7 });
      if (qualitySpec.parallaxLayers >= 3 && pxMist) {
        gsap.set(pxMist, { yPercent: s.progress * -12 });
        pxLanterns && gsap.set(pxLanterns, { yPercent: s.progress * -18 });
      }

      const curY = scroller && scroller !== window ? scroller.scrollTop : window.scrollY;
      if (!settledInitial) {
        if (curY >= 4) settledInitial = true;
        else return;
      }
      const nextIdx = curY < 4 ? 0 : Math.min(N - 1, Math.floor(s.progress * N * 0.999));
      setDest(nextIdx);
    },
    onLeave: () => {
      onHeroActiveChange(false);
      if (!reduceMotion && !isReducedMotion()) {
        const mainSection = document.getElementById('hj-main-content');
        if (mainSection) {
          gsap.fromTo(
            mainSection,
            { y: 40, opacity: 0.72 },
            { y: 0, opacity: 1, duration: 0.52, ease: 'power3.out', clearProps: 'transform,opacity' }
          );
        }
        gsap.to([titleWrap, regionEl, lineEl], {
          y: -18,
          opacity: 0.45,
          duration: 0.36,
          ease: 'power2.out'
        });
      }
      if (!finishedOnce) {
        finishedOnce = true;
        onFinish();
      }
    },
    onEnterBack: () => {
      onHeroActiveChange(true);
      gsap.to([titleWrap, regionEl, lineEl], {
        y: 0,
        opacity: 1,
        duration: 0.36,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });
    },
    onEnter: () => onHeroActiveChange(true),
    onRefresh: () => thread && thread.build()
  });

  const onScrollerScroll = () => {
    const curY = scroller && scroller !== window ? scroller.scrollTop : window.scrollY;
    const heroVisible = curY < st.end + window.innerHeight * 0.85;
    onHeroActiveChange(heroVisible);
  };
  (scroller || window).addEventListener('scroll', onScrollerScroll, { passive: true });

  const posOf = i => (N <= 1 ? st.start : st.start + ((i + 0.45) / N) * (st.end - st.start));

  const onKeyDown = e => {
    if (!st.isActive || root.classList.contains('hj-is-loading')) return;
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      if (idx < N - 1) { e.preventDefault(); lenis.scrollTo(posOf(idx + 1), { duration: 1.05 }); }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      if (idx > 0) { e.preventDefault(); lenis.scrollTo(posOf(idx - 1), { duration: 1.05 }); }
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return {
    st,
    posOf,
    setDest,
    lockInitial() {
      settledInitial = false;
    },
    unlockInitial() {
      settledInitial = true;
    },
    applyQuality(nextSpec) {
      qualitySpec = nextSpec;
    },
    get index() { return idx; },
    get current() { return D[idx] || D[0]; },
    destroy() {
      clearTimeout(settlePreloadTimer);
      if (tl) tl.kill();
      if (kenBurnsTween) kenBurnsTween.kill();
      st.kill();
      (scroller || window).removeEventListener('scroll', onScrollerScroll);
      window.removeEventListener('keydown', onKeyDown);
    }
  };
}
