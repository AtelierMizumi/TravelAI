/* =====================================================================
   SHARED DESTINATION FRAMES CONTROLLER (mode: 'hero' | 'page')
   - Single WebGLRenderer canvas drives both rails (landmarks left, dishes right)
   - Automatic flat-DOM fallback (?flat=1, coarse/small viewport, or WebGL error)
   - Single gsap.ticker loop (zero standalone rAF); full cleanup in destroy()
   ===================================================================== */
import { ensureGsapRegistered } from './gsap-runtime.js';
import { TRIP } from './data.js';
import { $, escapeHtml, isReducedMotion, splitChars } from './utils.js';
import { applyImageSource } from './images.js';
import { createDualFrames3D } from './frames3d.js';
import {
  createDualFlatFrames,
  normalizeRailItems,
  renderFrameImgMarkup,
  shouldUseFlatFrames
} from './flat-frames.js';
import { createPetals } from './petals.js';
import {
  buildIntroMarkup,
  createHeroGlow,
  createKenBurnsController,
  playCircularReveal,
  shouldSkipIntro
} from './intro-layout.js';
import { createThread } from './thread.js';
import { createJourney } from './journey.js';
import { createTour } from './tour.js';
import { buildDetailMarkup, createDetail } from './detail.js';
import { buildCardViewModel, createFocusRestorer } from './detail-helpers.js';

function buildMarkup({ mode, skipIntro }) {
  const isHero = mode !== 'page';
  return `
    ${isHero && !skipIntro ? buildIntroMarkup(TRIP) : ''}
    <section class="hj-stage ${isHero ? 'hj-stage--hero' : 'hj-stage--page'}" data-mode="${isHero ? 'hero' : 'page'}">
      <div class="hj-bgwrap" aria-hidden="true">
        <div class="hj-bg">
          <img class="hj-bg__img" alt="" decoding="async" />
          <div class="hj-bg__scrim"></div>
        </div>
        ${isHero ? '<div class="hj-wipe"><img class="hj-bg__img hj-bg-wipe" alt="" decoding="async" /></div>' : ''}
      </div>

      ${isHero ? `
      <div class="hj-px hj-px--clouds" aria-hidden="true"></div>
      <div class="hj-px hj-px--mist" aria-hidden="true"></div>
      <div class="hj-px hj-px--lanterns" aria-hidden="true">
        <span class="hj-orb hj-orb--1"></span>
        <span class="hj-orb hj-orb--2"></span>
        <span class="hj-orb hj-orb--3"></span>
      </div>
      <svg class="hj-ring" aria-hidden="true">
        <circle class="hj-ring-g" r="0"/>
        <circle class="hj-ring-c" r="0"/>
      </svg>
      <nav class="hj-jrail" aria-label="Các chặng điểm đến">
        <svg class="hj-jrail__svg" preserveAspectRatio="none">
          <path class="hj-thread-glow"/>
          <path class="hj-thread-path"/>
        </svg>
        <div class="hj-jrail__boat" aria-hidden="true">
          <svg viewBox="0 0 24 14" width="18" height="11">
            <path d="M2 8.5 Q12 13.5 22 8.5 L19 5.5 L5 5.5 Z" fill="currentColor"/>
            <circle cx="12" cy="4" r="2.3" fill="#FFF7DE"/>
          </svg>
        </div>
        <ol class="hj-jrail__dots"></ol>
      </nav>` : ''}

      <canvas class="hj-frames-canvas" aria-hidden="true"></canvas>

      <div class="hj-rail hj-rail--left" role="region" aria-label="Thắng cảnh">
        <div class="hj-rail__a11y"></div>
        <div class="hj-rail__flat"></div>
      </div>

      <div class="hj-rail hj-rail--right" role="region" aria-label="Ẩm thực địa phương">
        <div class="hj-rail__a11y"></div>
        <div class="hj-rail__flat"></div>
      </div>

      <header class="hj-center">
        ${isHero ? '<div class="hj-userbar" hidden></div>' : ''}
        <p class="hj-kicker"></p>
        <div class="hj-float">
          <h1 class="hj-title">
            <span class="hj-title-base"></span>
            <span class="hj-title-lit" aria-hidden="true"></span>
          </h1>
        </div>
        <p class="hj-sub"></p>
        ${isHero ? '<p class="hj-hint">Bấm khung ảnh hai bên để xem · Cuộn xuống để đi tiếp</p>' : ''}
        ${isHero ? '<nav class="hj-stage-nav" aria-label="Điểm đến nổi bật"></nav>' : ''}
      </header>

      <div class="hj-mrails" aria-label="Khám phá thắng cảnh và ẩm thực">
        <div class="hj-mrail hj-mrail--left" data-side="left"></div>
        <div class="hj-mrail hj-mrail--right" data-side="right"></div>
      </div>

      <article class="hj-card hj-icard" role="dialog" aria-modal="false" aria-live="polite" hidden>
        <button type="button" class="hj-card__close hj-icard__x" aria-label="Đóng thẻ mô tả">&times;</button>
        <span class="hj-card__kicker hj-icard__kicker"></span>
        <h2 class="hj-card__title hj-icard__name"></h2>
        <p class="hj-card__short hj-icard__short"></p>
        <p class="hj-icard__story"></p>
        <p class="hj-card__meta hj-icard__meta"></p>
        <div class="hj-card__actions hj-icard__actions"></div>
        <div class="hj-icard__quota hj-ic-quota" hidden></div>
      </article>

      ${isHero ? `<button class="hj-autoplay" type="button"><span class="hj-autoplay__dot"></span>Tự chạy</button>
      <p class="hj-scroll" aria-hidden="true"><span></span>Cuộn du hành</p>` : ''}
    </section>
    ${buildDetailMarkup()}
  `;
}

function detectWebGLSupport() {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext?.('webgl2') || probe.getContext?.('webgl'));
  } catch {
    return false;
  }
}

export function initDestinationFrames({
  root,
  scroller = null,
  mode = 'hero',
  destinations,
  destination = null,
  initialStageIndex = 0,
  deepLink = null,
  userState = {},
  forceFlat = false,
  createFrames3D = createDualFrames3D,
  createScrollTrigger,
  onHeroActiveChange = () => {},
  onDestChange = () => {},
  onFinish = () => {},
  onSponsoredImpression = () => {},
  onNavigate = () => {},
  onSelect = () => {}
} = {}) {
  const noopCtrl = {
    mode: mode === 'page' ? 'page' : 'hero',
    isFlat: true,
    destroy() {},
    scrollToSection() {},
    setStage() {},
    selectLandmark() {},
    selectDish() {},
    dismissSelection() {},
    refreshUserState() {},
    syncData() {},
    getState() {
      return {
        mode: mode === 'page' ? 'page' : 'hero',
        stageIndex: 0,
        selected: null,
        isFlat: true,
        destroyed: true
      };
    }
  };

  if (!root || typeof window === 'undefined') return noopCtrl;

  const isHero = mode !== 'page';
  const normalizedMode = isHero ? 'hero' : 'page';
  const { gsap } = ensureGsapRegistered();
  const reduceMotion = isReducedMotion();

  let list = destination
    ? [destination]
    : Array.isArray(destinations) && destinations.length
      ? [...destinations]
      : [...TRIP.destinations];

  let stageIndex = Math.max(
    0,
    Math.min(
      list.length - 1,
      deepLink && typeof deepLink.destIndex === 'number' ? deepLink.destIndex : initialStageIndex
    )
  );
  let currentUserState = { ...userState };
  let selected = null; // { side: 'left' | 'right', index: number, item }
  let destroyed = false;
  let visible = true;

  const skipIntro = shouldSkipIntro({
    mode: normalizedMode,
    search: window.location?.search || '',
    deepLink,
    storage: window.sessionStorage
  });

  root.classList.add('hj-root');
  if (!isHero) root.classList.add('hj-root--page');
  if (!skipIntro) root.classList.add('hj-is-loading');
  root.innerHTML = buildMarkup({ mode: normalizedMode, skipIntro });

  const stageEl = $('.hj-stage', root);
  const bgImgEl = $('.hj-bg__img', root);
  const canvasEl = $('.hj-frames-canvas', root);
  const leftA11yBox = $('.hj-rail--left .hj-rail__a11y', root);
  const rightA11yBox = $('.hj-rail--right .hj-rail__a11y', root);
  const leftFlatBox = $('.hj-rail--left .hj-rail__flat', root);
  const rightFlatBox = $('.hj-rail--right .hj-rail__flat', root);
  const userBarEl = $('.hj-userbar', root);
  const kickerEl = $('.hj-kicker', root);
  const titleEl = $('.hj-title', root);
  const titleBaseEl = $('.hj-title-base', root);
  const titleLitEl = $('.hj-title-lit', root);
  const subEl = $('.hj-sub', root);
  const navEl = $('.hj-stage-nav', root);
  const mobileLeftEl = $('.hj-mrail--left', root);
  const mobileRightEl = $('.hj-mrail--right', root);
  const cardEl = $('.hj-card', root) || $('.hj-icard', root);
  const cardCloseEl = $('.hj-card__close', root) || $('.hj-icard__x', root);
  const cardKickerEl = $('.hj-card__kicker', root) || $('.hj-icard__kicker', root);
  const cardTitleEl = $('.hj-card__title', root) || $('.hj-icard__name', root);
  const cardShortEl = $('.hj-card__short', root) || $('.hj-icard__short', root);
  const cardStoryEl = $('.hj-icard__story', root);
  const cardMetaEl = $('.hj-card__meta', root) || $('.hj-icard__meta', root);
  const cardActionsEl = $('.hj-card__actions', root) || $('.hj-icard__actions', root);
  const cardQuotaEl = $('.hj-ic-quota', root);
  const detailEl = $('.hj-detail', root);
  if (detailEl && typeof document !== 'undefined' && document.body?.appendChild) {
    document.body.appendChild(detailEl);
  }

  const currentDest = () => list[stageIndex] || list[0];

  function renderUserBar() {
    if (!userBarEl) return;
    if (!isHero || !currentUserState?.userName) {
      userBarEl.hidden = true;
      userBarEl.innerHTML = '';
      return;
    }
    const badgeTxt = currentUserState.badge ? ` · ${escapeHtml(currentUserState.badge)}` : '';
    userBarEl.hidden = false;
    userBarEl.innerHTML = `
      <span class="hj-userbar__greet">Xin chào <strong>${escapeHtml(currentUserState.userName)}</strong>${badgeTxt}</span>
      <button type="button" class="hj-btn hj-my-trips-btn">Lịch trình của bạn</button>
    `;
  }

  const destTitle = (dest) => dest?.key || dest?.name || dest?.province || '';

  function renderStageNav() {
    if (!navEl) return;
    if (!isHero || list.length <= 1) {
      navEl.innerHTML = '';
      return;
    }
    navEl.innerHTML = list
      .map(
        (d, idx) =>
          `<button type="button" class="hj-stage-nav__dot ${idx === stageIndex ? 'is-active' : ''}" data-stage="${idx}" aria-pressed="${idx === stageIndex}">${escapeHtml(destTitle(d))}</button>`
      )
      .join('');
  }

  function renderMobileRails(dest) {
    const landmarks = normalizeRailItems(dest.landmarks, 'thắng cảnh');
    const dishes = normalizeRailItems(dest.dishes, 'ẩm thực');
    const renderStrip = (container, items, side) => {
      if (!container) return;
      const kindLabel = side === 'left' ? 'Thắng cảnh' : 'Ẩm thực';
      container.innerHTML = items
        .map(
          (it, idx) => `
          <button type="button" class="hj-mframe" data-side="${side}" data-i="${idx}" aria-pressed="false" aria-label="${escapeHtml(kindLabel)}: ${escapeHtml(it.name)} — ${escapeHtml(it.short || '')}">
            ${renderFrameImgMarkup(it, 'mobile')}
            <span class="hj-mframe__cap">${escapeHtml(it.name)}</span>
          </button>`
        )
        .join('');
    };
    renderStrip(mobileLeftEl, landmarks, 'left');
    renderStrip(mobileRightEl, dishes, 'right');
  }

  function syncMobileRails(side, index) {
    [
      { el: mobileLeftEl, side: 'left' },
      { el: mobileRightEl, side: 'right' }
    ].forEach(({ el, side: railSide }) => {
      if (!el) return;
      el.querySelectorAll('[data-i]').forEach((btn) => {
        const on = railSide === side && Number(btn.dataset.i) === index;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', String(on));
      });
    });
  }

  const cardFocusRestorer = createFocusRestorer();

  function hideCard({ restoreFocus = false } = {}) {
    if (!cardEl) return;
    cardEl.hidden = true;
    cardEl.classList.remove('is-open', 'is-left', 'is-right');
    if (cardQuotaEl) {
      cardQuotaEl.hidden = true;
      cardQuotaEl.innerHTML = '';
    }
    root.classList.remove('hj-has-selection');
    if (restoreFocus) cardFocusRestorer.restore();
  }

  function showCard(side, item) {
    if (!cardEl || !item) return;
    const dest = currentDest();
    const vm = buildCardViewModel(item, side === 'left' ? 'landmark' : 'dish', dest, currentUserState);
    if (cardQuotaEl) {
      cardQuotaEl.hidden = true;
      cardQuotaEl.innerHTML = '';
    }
    if (cardKickerEl) cardKickerEl.textContent = vm.kicker;
    if (cardTitleEl) cardTitleEl.textContent = vm.name;
    if (cardShortEl) cardShortEl.textContent = vm.short;
    if (cardStoryEl) cardStoryEl.textContent = vm.story;
    if (cardMetaEl) {
      cardMetaEl.textContent = vm.isDish
        ? [vm.price, vm.whereValue].filter(Boolean).join(' · ')
        : [vm.hours, vm.price, vm.whereValue].filter(Boolean).join(' · ');
    }

    const buttons = [];
    if (item.isPlaceholder) {
      buttons.push(`<button type="button" class="hj-btn hj-btn--primary" data-action="itinerary">Hỏi AI về điểm đến</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="tours">Xem tour cùng tỉnh</button>`);
    } else if (item.isSponsored) {
      buttons.push(`<button type="button" class="hj-btn hj-btn--primary" data-action="sponsored">Xem ưu đãi tài trợ</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="map">Xem trên bản đồ</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="more">Chi tiết</button>`);
      if (item.campaignId || item.sponsoredCampaignId) {
        onSponsoredImpression(item.campaignId || item.sponsoredCampaignId);
      }
    } else if (vm.isDish) {
      buttons.push(`<button type="button" class="hj-btn hj-btn--primary" data-action="itinerary">${escapeHtml(vm.aiLabel)}</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="tours">Xem tour</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="more">Chi tiết</button>`);
    } else {
      buttons.push(`<button type="button" class="hj-btn hj-btn--primary" data-action="map">Xem trên bản đồ</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="ai-heritage">Hỏi AI về di sản này</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="itinerary">${escapeHtml(vm.aiLabel)}</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="tours">Xem tour</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="hotels">Xem khách sạn</button>`);
      buttons.push(`<button type="button" class="hj-btn" data-action="more">Chi tiết</button>`);
    }

    if (cardActionsEl) cardActionsEl.innerHTML = buttons.join('');
    cardEl.hidden = false;
    cardEl.classList.toggle('is-left', !vm.isDish);
    cardEl.classList.toggle('is-right', vm.isDish);
    cardEl.classList.add('is-open');
    root.classList.add('hj-has-selection');
  }

  function applyDestinationChrome(dest) {
    if (!dest) return;
    const label = destTitle(dest);
    const heroImg = dest.bg || dest.hero || '';
    if (dest.accent) {
      root.style.setProperty('--hero-accent', dest.accent);
    }
    if (kickerEl) kickerEl.textContent = dest.region || dest.kicker || dest.province || '';
    if (titleBaseEl) {
      titleBaseEl.textContent = label;
      if (isHero && typeof titleBaseEl.querySelectorAll === 'function') splitChars(titleBaseEl);
    }
    if (titleLitEl) {
      titleLitEl.textContent = label;
      if (isHero && typeof titleLitEl.querySelectorAll === 'function') splitChars(titleLitEl);
    }
    if (subEl) subEl.textContent = dest.line || dest.sub || '';
    if (bgImgEl && heroImg) {
      applyImageSource(bgImgEl, heroImg, {
        alt: label,
        sizes: '100vw',
        fallbackLabel: label
      });
    }
    renderStageNav();
    renderMobileRails(dest);
  }

  let frames = null;
  let useFlat = false;
  let journey = null;
  let wipeTween = null;
  const wipeWrapEl = $('.hj-wipe', root);
  const wipeImgEl = $('.hj-bg-wipe', root);

  function dismissSelection({ restoreFocus = false } = {}) {
    if (destroyed) return;
    selected = null;
    frames?.present('left', -1);
    frames?.present('right', -1);
    hideCard({ restoreFocus });
    syncMobileRails(null, -1);
    onSelect(null);
  }

  function pickSideItem(side, index, triggerEl = null) {
    if (destroyed) return;
    const dest = currentDest();
    const items =
      side === 'left'
        ? normalizeRailItems(dest?.landmarks, 'thắng cảnh')
        : normalizeRailItems(dest?.dishes, 'ẩm thực');
    if (index < 0 || index >= items.length) {
      dismissSelection();
      return;
    }
    if (selected && selected.side === side && selected.index === index) {
      dismissSelection({ restoreFocus: Boolean(triggerEl) });
      return;
    }
    const item = items[index];
    if (triggerEl || (typeof document !== 'undefined' && document.activeElement)) {
      cardFocusRestorer.capture(triggerEl || (typeof document !== 'undefined' ? document.activeElement : null));
    }
    selected = { side, index, item };
    frames?.present(side, index);
    showCard(side, item);
    syncMobileRails(side, index);
    onSelect({ side, index, item, destination: dest });
  }

  const detail = createDetail({
    el: detailEl,
    inertTargets: [stageEl],
    listenKeyboard: false,
    getUserState: () => currentUserState,
    onOpen: () => frames?.setPaused?.(true),
    onClose: () => frames?.setPaused?.(false),
    onAction: (action) => onNavigate(action)
  });

  function mountFramesEngine(dest) {
    const landmarks = normalizeRailItems(dest.landmarks, 'thắng cảnh');
    const dishes = normalizeRailItems(dest.dishes, 'ẩm thực');
    const coarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    const shouldFlat = shouldUseFlatFrames({
      search: window.location?.search || '',
      forceFlat,
      viewportWidth: window.innerWidth || 1280,
      coarsePointer,
      webglSupported: detectWebGLSupport()
    });

    if (!shouldFlat && canvasEl) {
      try {
        frames = createFrames3D({
          rootEl: stageEl || root,
          canvas: canvasEl,
          leftA11yBox,
          rightA11yBox,
          leftItems: landmarks,
          rightItems: dishes,
          onPickLeft: (idx, btn) => pickSideItem('left', idx, btn),
          onPickRight: (idx, btn) => pickSideItem('right', idx, btn),
          onOutside: () => dismissSelection(),
          onLand: (_x, _y, item) => {
            if (!destroyed && selected && selected.item === item) {
              showCard(selected.side, item);
            }
          }
        });
        useFlat = false;
        root.classList.remove('hj-flat-mode');
        return;
      } catch {
        // WebGL context creation failed; fall through to flat DOM fallback
      }
    }

    useFlat = true;
    root.classList.add('hj-flat-mode');
    canvasEl?.remove();
    frames = createDualFlatFrames({
      rootEl: root,
      leftContainer: leftFlatBox,
      rightContainer: rightFlatBox,
      leftItems: landmarks,
      rightItems: dishes,
      onPickLeft: (idx, btn) => pickSideItem('left', idx, btn),
      onPickRight: (idx, btn) => pickSideItem('right', idx, btn),
      onLand: (_x, _y, item) => {
        if (!destroyed && selected && selected.item === item) {
          showCard(selected.side, item);
        }
      }
    });
  }

  function setStage(nextIdx, { silent = false } = {}) {
    if (destroyed || !list.length) return;
    const clamped = Math.max(0, Math.min(list.length - 1, nextIdx));
    const changed = clamped !== stageIndex;
    stageIndex = clamped;
    const dest = currentDest();
    dismissSelection();
    journey?.syncIndex(clamped);

    if (changed && isHero && wipeWrapEl && wipeImgEl && !reduceMotion) {
      const heroImg = dest.bg || dest.hero || '';
      if (heroImg) {
        applyImageSource(wipeImgEl, heroImg, {
          alt: destTitle(dest),
          sizes: '100vw',
          fallbackLabel: destTitle(dest)
        });
      }
      frames?.flyOut?.('left');
      frames?.flyOut?.('right');
      wipeTween?.kill();
      wipeTween = gsap.fromTo(
        wipeWrapEl,
        { clipPath: 'circle(0% at 50% 50%)', opacity: 1 },
        {
          clipPath: 'circle(150% at 50% 50%)',
          duration: 0.85,
          ease: 'expo.inOut',
          onComplete: () => {
            if (destroyed) return;
            applyDestinationChrome(dest);
            gsap.set(wipeWrapEl, { clipPath: 'circle(0% at 50% 50%)', opacity: 0 });
            frames?.dropIn('left', normalizeRailItems(dest.landmarks, 'thắng cảnh'));
            frames?.dropIn('right', normalizeRailItems(dest.dishes, 'ẩm thực'));
          }
        }
      );
    } else {
      applyDestinationChrome(dest);
      if (changed) {
        frames?.dropIn('left', normalizeRailItems(dest.landmarks, 'thắng cảnh'));
        frames?.dropIn('right', normalizeRailItems(dest.dishes, 'ẩm thực'));
      }
    }
    if (!silent) onDestChange(stageIndex, dest);
  }

  function applyDeepLink(link) {
    if (!link || destroyed) return;
    if (typeof link.destIndex === 'number' && link.destIndex !== stageIndex) {
      setStage(link.destIndex, { silent: false });
    }
    if (typeof link.itemIndex === 'number') {
      pickSideItem(link.kind === 'dish' ? 'right' : 'left', link.itemIndex);
    }
  }

  const initialDest = currentDest();
  renderUserBar();
  applyDestinationChrome(initialDest);
  mountFramesEngine(initialDest);

  const heroGlow = createHeroGlow(titleEl, titleLitEl);
  const kenBurns = createKenBurnsController(bgImgEl, { reduceMotion });
  kenBurns.start();

  const canCreateDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  const canAppendOverlay = canCreateDom && typeof root.appendChild === 'function';

  const finePointer = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
  let cursor = null;
  let mx = (window.innerWidth || 1280) / 2;
  let my = (window.innerHeight || 720) / 2;
  let cx = mx;
  let cy = my;
  let onWindowPointerMove = null;

  if (finePointer) {
    if (canAppendOverlay) {
      cursor = document.createElement('div');
      cursor.className = 'hj-cursor';
      cursor.setAttribute?.('aria-hidden', 'true');
      cursor.innerHTML = '<span>Xem</span>';
      root.appendChild(cursor);
    }
    onWindowPointerMove = (e) => {
      if (destroyed) return;
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mx = e.clientX;
      my = e.clientY;
      cursor?.classList?.add('is-on');
      if (!root.classList.contains('hj-is-auto')) {
        heroGlow.spot(e.clientX, e.clientY);
      }
    };
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  }

  let petals = null;
  let petalsCanvas = null;
  if (canAppendOverlay && !reduceMotion) {
    petalsCanvas = document.createElement('canvas');
    petalsCanvas.className = 'hj-petals';
    petalsCanvas.setAttribute?.('aria-hidden', 'true');
    root.appendChild(petalsCanvas);
    petals = createPetals(petalsCanvas, isHero ? 42 : 24);
  }

  let thread = null;
  let tour = null;
  if (isHero) {
    thread = createThread({
      root,
      destinations: list,
      listenResize: false,
      onSelect: (idx) => (journey ? journey.scrollToStage(idx) : setStage(idx))
    });
    journey = createJourney({
      root,
      scroller,
      destinations: list,
      initialIndex: stageIndex,
      frames,
      thread,
      listenKeyboard: false,
      setStage: (idx) => setStage(idx),
      onHeroActiveChange,
      onFinish,
      ...(createScrollTrigger ? { createScrollTrigger } : {})
    });
    if (deepLink && stageIndex > 0) {
      journey.lockInitial();
    }
    tour = createTour({
      root,
      journey,
      destinations: list,
      selectLandmark: (idx) => pickSideItem('left', idx),
      selectDish: (idx) => pickSideItem('right', idx),
      dismissSelection,
      heroGlow,
      onFinish
    });
  }

  const autoMode = (() => {
    try {
      return new URLSearchParams(window.location?.search || '').get('auto') === '1';
    } catch {
      return false;
    }
  })();

  const introCtrl = !skipIntro
    ? playCircularReveal({
        root,
        petals,
        reduceMotion,
        storage: window.sessionStorage,
        onComplete: () => {
          thread?.build();
          if (autoMode && tour) void tour.start();
        }
      })
    : null;

  if (skipIntro) {
    thread?.build();
    if (autoMode && tour) void tour.start();
  }

  let lastTime = 0;
  const onTick = (elapsedSec) => {
    if (destroyed || !visible) return;
    const dt = lastTime ? Math.min(0.05, Math.max(0.001, elapsedSec - lastTime)) : 0.016;
    lastTime = elapsedSec;
    frames?.step(elapsedSec, dt);
    petals?.step(dt);
    if (cursor) {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    }
  };
  gsap.ticker.add(onTick);

  const onResize = () => {
    if (destroyed) return;
    frames?.resize();
    thread?.scheduleBuild?.();
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      if (detail.isOpen) {
        detail.close({ restoreFocus: true });
        return;
      }
      if (selected) {
        dismissSelection({ restoreFocus: true });
        return;
      }
    }
    journey?.handleKeyDown(e);
  };
  const onUserBarClick = (e) => {
    if (e.target?.closest?.('.hj-my-trips-btn')) {
      e.stopPropagation();
      onNavigate({ type: 'my-trips' });
    }
  };
  const onNavClick = (e) => {
    const btn = e.target?.closest?.('[data-stage]');
    if (!btn) return;
    const idx = Number(btn.dataset.stage);
    if (journey) journey.scrollToStage(idx);
    else setStage(idx);
  };
  const onMobileClick = (e) => {
    const btn = e.target?.closest?.('[data-side][data-i]');
    if (!btn) return;
    pickSideItem(btn.dataset.side, Number(btn.dataset.i), btn);
  };
  const onCardClose = () => dismissSelection({ restoreFocus: true });
  let sheetStartY = 0;
  const onCardTouchStart = (e) => {
    sheetStartY = e.touches?.[0]?.clientY ?? 0;
  };
  const onCardTouchEnd = (e) => {
    const endY = e.changedTouches?.[0]?.clientY ?? 0;
    if ((cardEl?.scrollTop || 0) <= 0 && endY - sheetStartY > 56) {
      dismissSelection({ restoreFocus: true });
    }
  };
  const onCardActionsClick = (e) => {
    const btn = e.target?.closest?.('[data-action]');
    if (!btn || !selected) return;
    const dest = currentDest();
    const item = selected.item;
    const actionType = btn.dataset.action;
    if (actionType === 'more') {
      detail.open(item, selected.side === 'left' ? 'landmark' : 'dish', dest, btn);
      return;
    }
    if ((actionType === 'itinerary' || actionType === 'ai-heritage') && currentUserState.aiQuotaAllowed === false) {
      if (cardQuotaEl) {
        cardQuotaEl.hidden = false;
        cardQuotaEl.innerHTML = `
          <span>${escapeHtml(currentUserState.aiQuotaMessage || 'Bạn đã dùng hết 10 lượt AI miễn phí hôm nay.')}</span>
          <button type="button" class="hj-btn hj-btn--accent" data-action="subscriptions">Nâng cấp gói</button>
        `;
      }
      return;
    }
    onNavigate({
      type: actionType,
      dest: dest.slug,
      destName: destTitle(dest),
      query: dest.tourQuery,
      province: dest.province,
      itemName: item.name,
      placeId: item.placeId ?? dest.leadPlaceId,
      latitude: item.latitude ?? null,
      longitude: item.longitude ?? null,
      mapUrl: item.mapUrl,
      campaignId: item.campaignId,
      targetKind: item.targetKind,
      targetId: item.targetId
    });
  };
  const onStageClick = (e) => {
    if (!selected) return;
    if (
      e.target?.closest?.('.hj-card') ||
      e.target?.closest?.('.hj-icard') ||
      e.target?.closest?.('.hj-pframe') ||
      e.target?.closest?.('.hj-mframe') ||
      e.target?.closest?.('.hj-rail-a11y__btn') ||
      e.target?.closest?.('.hj-stage-nav')
    ) {
      return;
    }
    dismissSelection();
  };

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('keydown', onKeyDown);
  userBarEl?.addEventListener('click', onUserBarClick);
  navEl?.addEventListener('click', onNavClick);
  mobileLeftEl?.addEventListener('click', onMobileClick);
  mobileRightEl?.addEventListener('click', onMobileClick);
  cardCloseEl?.addEventListener('click', onCardClose);
  cardEl?.addEventListener('touchstart', onCardTouchStart, { passive: true });
  cardEl?.addEventListener('touchend', onCardTouchEnd, { passive: true });
  cardActionsEl?.addEventListener('click', onCardActionsClick);
  cardQuotaEl?.addEventListener('click', onCardActionsClick);
  stageEl?.addEventListener('click', onStageClick);

  let observer = null;
  if (typeof IntersectionObserver === 'function' && stageEl) {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || destroyed) return;
        visible = entry.isIntersecting;
        frames?.setVisible(visible);
        if (isHero) onHeroActiveChange(visible);
      },
      { threshold: 0.05 }
    );
    observer.observe(stageEl);
  } else if (isHero) {
    onHeroActiveChange(true);
  }

  if (deepLink) {
    applyDeepLink(deepLink);
  }

  return {
    mode: normalizedMode,
    get isFlat() {
      return useFlat;
    },
    setStage,
    selectLandmark(index) {
      pickSideItem('left', index);
    },
    selectDish(index) {
      pickSideItem('right', index);
    },
    dismissSelection,
    scrollToSection(targetId) {
      if (destroyed || !targetId) return;
      const el = document.getElementById(targetId);
      el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    },
    openDetail() {
      if (destroyed || !selected) return;
      detail.open(selected.item, selected.side === 'left' ? 'landmark' : 'dish', currentDest());
    },
    closeDetail() {
      detail.close({ restoreFocus: true });
    },
    refreshUserState(nextUserState = {}) {
      if (destroyed) return;
      currentUserState = { ...nextUserState };
      renderUserBar();
      if (selected) showCard(selected.side, selected.item);
      detail.refreshUserState();
    },
    syncData(nextDestinations, pendingDeepLink = null) {
      if (destroyed || !Array.isArray(nextDestinations) || !nextDestinations.length) return;
      list = [...nextDestinations];
      stageIndex = Math.max(0, Math.min(list.length - 1, stageIndex));
      const dest = currentDest();
      applyDestinationChrome(dest);
      frames?.dropIn('left', normalizeRailItems(dest.landmarks, 'thắng cảnh'));
      frames?.dropIn('right', normalizeRailItems(dest.dishes, 'ẩm thực'));
      if (pendingDeepLink) applyDeepLink(pendingDeepLink);
    },
    getState() {
      return {
        mode: normalizedMode,
        stageIndex,
        selected,
        isFlat: useFlat,
        skipIntro,
        kenBurnsRunning: kenBurns.isRunning,
        journeyPinned: Boolean(journey?.pinned),
        tourRunning: Boolean(tour?.running),
        detailOpen: detail.isOpen,
        destroyed
      };
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      gsap.ticker.remove(onTick);
      introCtrl?.kill();
      wipeTween?.kill();
      kenBurns.destroy();
      observer?.disconnect();
      observer = null;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      if (onWindowPointerMove) {
        window.removeEventListener('pointermove', onWindowPointerMove);
      }
      userBarEl?.removeEventListener('click', onUserBarClick);
      navEl?.removeEventListener('click', onNavClick);
      mobileLeftEl?.removeEventListener('click', onMobileClick);
      mobileRightEl?.removeEventListener('click', onMobileClick);
      cardCloseEl?.removeEventListener('click', onCardClose);
      cardEl?.removeEventListener('touchstart', onCardTouchStart);
      cardEl?.removeEventListener('touchend', onCardTouchEnd);
      cardActionsEl?.removeEventListener('click', onCardActionsClick);
      cardQuotaEl?.removeEventListener('click', onCardActionsClick);
      stageEl?.removeEventListener('click', onStageClick);
      tour?.destroy();
      tour = null;
      detail.destroy();
      journey?.destroy();
      journey = null;
      thread?.destroy();
      thread = null;
      frames?.destroy();
      frames = null;
      petals?.destroy();
      petals = null;
      petalsCanvas?.remove?.();
      petalsCanvas = null;
      cursor?.remove?.();
      cursor = null;
      if (isHero) onHeroActiveChange(false);
      root.classList.remove('hj-root', 'hj-root--page', 'hj-flat-mode', 'hj-has-selection', 'hj-is-loading');
      root.style.removeProperty('--hero-accent');
      root.innerHTML = '';
    }
  };
}
