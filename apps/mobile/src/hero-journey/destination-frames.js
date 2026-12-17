/* =====================================================================
   SHARED DESTINATION FRAMES ENGINE  — 1 COMPONENT CHO CẢ HERO & DESTINATION PAGE
   - mode: 'hero' (toàn màn hình, pin, tiêu đề lớn, điều hướng nhiều điểm đến)
   - mode: 'page' (section ~88dvh trên trang địa danh, không pin, không intro/wipe)
   - 1 WebGLRenderer cho cả 2 ray (landmarks trái, dishes phải), dự phòng DOM phẳng
   - 1 đồng hồ gsap.ticker (Lenis + Three.js + Petals + FPS monitor), không rAF thừa
   ===================================================================== */
import { ensureGsapRegistered } from './gsap-runtime.js';
import { getSiteLenis } from './site-lenis.js';
import { TRIP } from './data.js';
import { $, $$, isReducedMotion } from './utils.js';
import { applyImageSource, resolveResponsiveAsset } from './images.js';
import { createFpsMonitor, resolveInitialQualityProfile } from './quality.js';
import { createPetals } from './petals.js';
import { createThread } from './thread.js';
import { createJourney } from './journey.js';
import { createDetail } from './detail.js';
import { createTour } from './tour.js';

const INTRO_SESSION_KEY = 'travelai_hj_intro_seen_v1';

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Image fallback chain: original URL on first error, then a placeholder. Attached as
// listeners after markup insertion so no JS is ever built from data (no inline on* handlers).
function wireImageFallbacks(container) {
  if (!container) return;
  container.querySelectorAll('img[data-placeholder-src]').forEach(img => {
    img.addEventListener('error', () => {
      if (img.dataset.fallbackStage === '0' && img.dataset.fallbackSrc) {
        img.dataset.fallbackStage = '1';
        img.removeAttribute('srcset');
        img.src = img.dataset.fallbackSrc;
        return;
      }
      if (img.dataset.fallbackStage === 'final') return;
      img.dataset.fallbackStage = 'final';
      img.removeAttribute('srcset');
      img.src = img.dataset.placeholderSrc;
    });
  });
}

function makeUpdatingPlaceholder(kindLabel) {
  return {
    id: `updating-${kindLabel}`,
    name: 'Đang cập nhật',
    img: '',
    isPlaceholder: true,
    short: `Dữ liệu ${kindLabel} cho điểm đến này đang được đội ngũ TravelAI bổ sung.`,
    desc: `Bạn vẫn có thể xem bản đồ, hỏi trợ lý AI hoặc đặt tour/khách sạn trong tỉnh bên dưới.`,
    history: 'Nội dung di sản sẽ tự động hiển thị ngay khi được thêm từ hệ thống.',
    taste: 'Đặc sản địa phương đang được cập nhật từ dữ liệu vùng miền.',
    hours: 'Đang cập nhật',
    price: 'Đang cập nhật',
    whereToEat: 'Đang cập nhật',
    address: 'Việt Nam'
  };
}

function normalizeRailItems(items, kindLabel) {
  const valid = (Array.isArray(items) ? items : []).filter(Boolean);
  if (valid.length > 0) return valid;
  return [makeUpdatingPlaceholder(kindLabel)];
}

function renderFrameImgMarkup(it) {
  if (it.isPlaceholder || !it.img) {
    if (!it.isPlaceholder && !it.img && typeof console !== 'undefined') {
      console.warn('[TravelAI Hero] Missing image for item:', it.id || it.name);
    }
    return `<span class="hj-pframe__img" aria-hidden="true" style="display:grid;place-items:center;padding:8px;font-size:11px;color:var(--hero-frame-ink);opacity:0.75;">Đang cập nhật ảnh</span>`;
  }
  const asset = resolveResponsiveAsset(it.img, it.name);
  const srcsetAttr = asset.srcset ? ` srcset="${escapeHtml(asset.srcset)}" sizes="(max-width:767px) 44vw, 18vw"` : '';
  const blurBg = asset.blurSrc ? ` style="background-image:url('${escapeHtml(asset.blurSrc)}');background-size:cover"` : '';
  return `<span class="hj-pframe__img"${blurBg}><img src="${escapeHtml(asset.src)}"${srcsetAttr} alt="${escapeHtml(it.name)}" loading="lazy" decoding="async" data-fallback-stage="0" data-fallback-src="${escapeHtml(asset.originalSrc !== asset.src ? asset.originalSrc : '')}" data-placeholder-src="${escapeHtml(resolveResponsiveAsset('', it.name).src)}"></span>`;
}

function renderMobileImgMarkup(it) {
  if (it.isPlaceholder || !it.img) {
    if (!it.isPlaceholder && !it.img && typeof console !== 'undefined') {
      console.warn('[TravelAI Hero] Missing image for mobile item:', it.id || it.name);
    }
    return `<span class="hj-mframe__img" aria-hidden="true" style="display:grid;place-items:center;padding:6px;font-size:10px;color:var(--hero-frame-ink);opacity:0.75;">Đang cập nhật ảnh</span>`;
  }
  const asset = resolveResponsiveAsset(it.img, it.name);
  const srcsetAttr = asset.srcset ? ` srcset="${escapeHtml(asset.srcset)}" sizes="44vw"` : '';
  return `<span class="hj-mframe__img"><img src="${escapeHtml(asset.src)}"${srcsetAttr} alt="${escapeHtml(it.name)}" loading="lazy" decoding="async" data-fallback-stage="0" data-fallback-src="${escapeHtml(asset.originalSrc !== asset.src ? asset.originalSrc : '')}" data-placeholder-src="${escapeHtml(resolveResponsiveAsset('', it.name).src)}"></span>`;
}

function markPressed(container, activeIdx) {
  if (!container) return;
  container.querySelectorAll('[data-i]').forEach(el => {
    const on = +el.dataset.i === activeIdx;
    el.classList.toggle('is-on', on);
    el.setAttribute('aria-pressed', String(on));
  });
}

function createDualFlatFrames({
  leftContainer,
  rightContainer,
  leftItems,
  rightItems,
  onPickLeft,
  onPickRight,
  onLand
}) {
  const { gsap } = ensureGsapRegistered();
  const reduceMotion = isReducedMotion();
  const state = {
    left: { el: leftContainer, items: normalizeRailItems(leftItems, 'thắng cảnh'), presented: -1, onPick: onPickLeft },
    right: { el: rightContainer, items: normalizeRailItems(rightItems, 'ẩm thực'), presented: -1, onPick: onPickRight }
  };

  function renderSide(sideKey) {
    const st = state[sideKey];
    if (!st.el) return;
    st.el.innerHTML = st.items
      .map(
        (it, i) => `
      <button type="button" class="hj-pframe ${it.isSponsored ? 'hj-pframe--sponsored' : ''} ${it.isPlaceholder ? 'hj-pframe--placeholder' : ''}" data-i="${i}" aria-pressed="false">
        <span class="hj-pframe__pin" aria-hidden="true"></span>
        ${it.isSponsored ? `<span class="hj-pframe__tag">${escapeHtml(it.sponsoredBadge || 'Tài trợ')}</span>` : ''}
        ${renderFrameImgMarkup(it)}
        <span class="hj-pframe__cap">${escapeHtml(it.name)}</span>
      </button>`
      )
      .join('');
    wireImageFallbacks(st.el);
  }

  renderSide('left');
  renderSide('right');

  const bindSideClick = (sideKey) => e => {
    const b = e.target.closest('.hj-pframe');
    if (b) {
      e.stopPropagation();
      state[sideKey].onPick(+b.dataset.i);
    }
  };
  const onLeftClick = bindSideClick('left');
  const onRightClick = bindSideClick('right');
  leftContainer?.addEventListener('click', onLeftClick);
  rightContainer?.addEventListener('click', onRightClick);

  function present(sideKey, i) {
    const otherSide = sideKey === 'left' ? 'right' : 'left';
    if (i >= 0 && state[otherSide].presented >= 0) present(otherSide, -1);

    const st = state[sideKey];
    if (!st.el || i === st.presented) return;
    st.presented = i;
    const isLeft = sideKey === 'left';

    [...st.el.querySelectorAll('.hj-pframe')].forEach((el, k) => {
      const on = k === i;
      const behind = i >= 0 && !on;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', String(on));
      // Animate ONLY transform and opacity (no blur filter animations)
      gsap.to(el, {
        x: on ? (isLeft ? 74 : -74) : 0,
        y: behind ? (k < i ? -12 : 12) : 0,
        scale: on ? 1.12 : behind ? 0.92 : 1,
        rotation: on ? 0 : isLeft ? -4 : 4,
        opacity: behind ? 0.56 : 1,
        duration: reduceMotion ? 0.28 : 0.65,
        ease: on ? 'back.out(1.4)' : 'power3.out'
      });
      if (on && onLand) {
        const r = el.getBoundingClientRect();
        gsap.delayedCall(0.32, () => onLand(r.left + r.width / 2, r.top + r.height / 2, st.items[k]));
      }
    });
  }

  return {
    step() {},
    resize() {},
    setVisible() {},
    setPaused() {},
    applyQuality() {},
    setScrollPush() {},
    present,
    flyOut() {
      present('left', -1);
      present('right', -1);
      if (leftContainer) {
        gsap.to(leftContainer.querySelectorAll('.hj-pframe'), {
          x: -140, rotation: -16, opacity: 0, duration: 0.35, stagger: 0.03, ease: 'power3.in'
        });
      }
      if (rightContainer) {
        gsap.to(rightContainer.querySelectorAll('.hj-pframe'), {
          x: 140, rotation: 16, opacity: 0, duration: 0.35, stagger: 0.03, ease: 'power3.in'
        });
      }
    },
    dropIn(sideKey, nextItems) {
      const kindLabel = sideKey === 'right' ? 'ẩm thực' : 'thắng cảnh';
      const st = state[sideKey === 'right' ? 'right' : 'left'];
      if (!st) return;
      st.items = normalizeRailItems(nextItems, kindLabel);
      st.presented = -1;
      renderSide(sideKey === 'right' ? 'right' : 'left');
      if (st.el) {
        const rot = sideKey === 'right' ? 4 : -4;
        const startRot = sideKey === 'right' ? 12 : -12;
        gsap.fromTo(
          st.el.querySelectorAll('.hj-pframe'),
          { y: -160, rotation: startRot, opacity: 0 },
          { y: 0, rotation: rot, opacity: 1, duration: reduceMotion ? 0.4 : 1.0, stagger: 0.06, ease: 'back.out(1.3)' }
        );
      }
    },
    destroy() {
      if (leftContainer) {
        gsap.killTweensOf(leftContainer.querySelectorAll('.hj-pframe'));
        leftContainer.removeEventListener('click', onLeftClick);
      }
      if (rightContainer) {
        gsap.killTweensOf(rightContainer.querySelectorAll('.hj-pframe'));
        rightContainer.removeEventListener('click', onRightClick);
      }
    }
  };
}

function createMobileRow({ box, side = 'left', items: initialItems, kindLabel, onPick }) {
  const { gsap } = ensureGsapRegistered();
  const isLeft = side === 'left';
  const tapGuard = new WeakMap();

  function render(list) {
    const safeList = normalizeRailItems(list, kindLabel);
    box.innerHTML = safeList
      .map(
        (it, i) => `
      <button type="button" class="hj-mframe ${it.isSponsored ? 'hj-mframe--sponsored' : ''} ${it.isPlaceholder ? 'hj-mframe--placeholder' : ''}" data-i="${i}" aria-pressed="false">
        ${it.isSponsored ? `<span class="hj-mframe__tag">${escapeHtml(it.sponsoredBadge || 'Tài trợ')}</span>` : ''}
        ${renderMobileImgMarkup(it)}
        <span class="hj-mframe__cap">${escapeHtml(it.name)}</span>
      </button>`
      )
      .join('');
    wireImageFallbacks(box);
  }
  render(initialItems);

  // Guard accidental tap when swiping > 8px
  let dragMoved = false;
  let downX = 0, downY = 0;
  const onPointerDown = e => {
    dragMoved = false;
    downX = e.clientX;
    downY = e.clientY;
  };
  const onPointerMove = e => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 8) {
      dragMoved = true;
    }
  };
  const onClick = e => {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    const b = e.target.closest('.hj-mframe');
    if (b) {
      e.stopPropagation();
      onPick && onPick(+b.dataset.i);
    }
  };

  box.addEventListener('pointerdown', onPointerDown, { passive: true });
  box.addEventListener('pointermove', onPointerMove, { passive: true });
  box.addEventListener('click', onClick);

  return {
    mark: activeIdx => markPressed(box, activeIdx),
    flyOut: () => gsap.to(box.querySelectorAll('.hj-mframe'), { x: isLeft ? -48 : 48, opacity: 0, duration: 0.28, stagger: 0.03, ease: 'power2.in' }),
    dropIn: newItems => {
      render(newItems);
      gsap.fromTo(box.querySelectorAll('.hj-mframe'), { y: -32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.05, ease: 'back.out(1.3)' });
    },
    destroy() {
      gsap.killTweensOf(box.querySelectorAll('.hj-mframe'));
      box.removeEventListener('pointerdown', onPointerDown);
      box.removeEventListener('pointermove', onPointerMove);
      box.removeEventListener('click', onClick);
      void tapGuard;
    }
  };
}

function buildMarkup({ mode, skipIntro }) {
  const isHero = mode === 'hero';
  return `
    ${isHero && !skipIntro ? `
    <div class="hj-intro" aria-hidden="true">
      <svg class="hj-intro__ring" viewBox="0 0 200 200"><circle cx="100" cy="100" r="92"/></svg>
      <div class="hj-intro__mono"><span>${TRIP.mono[0]}</span><i>·</i><span>${TRIP.mono[1]}</span></div>
      <p class="hj-intro__line">${TRIP.introLine}</p>
    </div>` : ''}

    ${isHero ? `<div class="hj-letterbox" aria-hidden="true"><i></i><i></i></div>` : ''}

    <section class="hj-journey" aria-label="Khám phá thắng cảnh và ẩm thực bản địa">
      <div class="hj-stage">
        <div class="hj-bgwrap">
          <img class="hj-bg hj-bg-main" alt="">
          ${isHero ? `<div class="hj-wipe"><img class="hj-bg hj-bg-wipe" alt=""></div>` : ''}
        </div>
        <div class="hj-bg-theme-tint" aria-hidden="true"></div>
        <div class="hj-shade" aria-hidden="true"></div>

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

        <p class="hj-rail-col__tag hj-rail-col__tag--left"><span>Thắng cảnh</span></p>
        <p class="hj-rail-col__tag hj-rail-col__tag--right"><span>Ẩm thực</span></p>
        <canvas class="hj-stage-gl"></canvas>
        <div class="hj-rail-a11y hj-left-a11y"></div>
        <div class="hj-rail-a11y hj-right-a11y"></div>
        <div class="hj-rail-flat hj-rail-flat--left" hidden></div>
        <div class="hj-rail-flat hj-rail-flat--right" hidden></div>

        <div class="hj-center">
          <p class="hj-eyebrow hj-region"></p>
          <div class="hj-float">
            <h1 class="hj-title">
              <span class="hj-title-base"></span>
              <span class="hj-title-lit" aria-hidden="true"></span>
            </h1>
          </div>
          <p class="hj-line"></p>
          <p class="hj-hint">Bấm khung ảnh hai bên để xem${isHero ? ' · Cuộn xuống để đi tiếp' : ''}</p>
          <div class="hj-userbar" hidden></div>
        </div>

        <div class="hj-mrails">
          <div class="hj-mrail-group">
            <p class="hj-mrail-group__lbl">Thắng cảnh tiêu biểu · vuốt ngang</p>
            <div class="hj-mrail hj-left-mobile" role="region" aria-label="Thắng cảnh"></div>
          </div>
          <div class="hj-mrail-group">
            <p class="hj-mrail-group__lbl">Ẩm thực đặc sản · vuốt ngang</p>
            <div class="hj-mrail hj-right-mobile" role="region" aria-label="Ẩm thực"></div>
          </div>
        </div>

        <article class="hj-icard" aria-live="polite" hidden>
          <button class="hj-icard__x" type="button" aria-label="Đóng thẻ mô tả">×</button>
          <p class="hj-icard__kicker"></p>
          <h2 class="hj-icard__name"></h2>
          <p class="hj-icard__short"></p>
          <p class="hj-icard__story"></p>
          <dl class="hj-icard__meta">
            <div class="hj-ic-row-hours"><dt>Giờ mở cửa</dt><dd class="hj-ic-hours"></dd></div>
            <div><dt>Chi phí</dt><dd class="hj-ic-price"></dd></div>
            <div><dt class="hj-ic-where-lbl">Địa chỉ</dt><dd class="hj-ic-where"></dd></div>
          </dl>
          <div class="hj-icard__actions"></div>
          <div class="hj-icard__quota hj-ic-quota" hidden></div>
        </article>

        ${isHero ? `<button class="hj-autoplay" type="button"><span class="hj-autoplay__dot"></span>Tự chạy</button>
        <p class="hj-scroll" aria-hidden="true"><span></span>Cuộn du hành</p>
        <div class="hj-hero-bottom-fade" aria-hidden="true"></div>` : ''}
      </div>
    </section>

    <aside class="hj-detail hj-root" aria-hidden="true" data-lenis-prevent>
      <div class="hj-detail__scrim" data-hj-close></div>
      <div class="hj-detail__postcard" aria-hidden="true">
        <span class="hj-dt-postcard-mono">Bưu thiếp · Hội An</span>
        <p class="hj-dt-postcard-txt is-empty">Ghi vài dòng cảm nhận tại phố cổ…</p>
        <i class="hj-detail__sign">— kỷ niệm hành trình</i>
      </div>
      <div class="hj-detail__panel" role="dialog" aria-modal="true" aria-labelledby="hjDtName">
        <header class="hj-detail__head">
          <p class="hj-eyebrow hj-dt-eyebrow">Hội An · Thắng cảnh</p>
          <button class="hj-detail__x" type="button" data-hj-close aria-label="Đóng">×</button>
        </header>
        <div class="hj-detail__hero"><img class="hj-dt-img" alt=""></div>
        <div>
          <h3 class="hj-detail__title hj-dt-name" id="hjDtName">—</h3>
          <p class="hj-detail__short hj-dt-short"></p>
          <p class="hj-detail__desc hj-dt-desc"></p>
        </div>
        <div class="hj-detail__box">
          <p class="hj-label hj-dt-story-lbl">Câu chuyện &amp; lịch sử</p>
          <p class="hj-detail__txt hj-dt-story"></p>
        </div>
        <div class="hj-detail__grid">
          <div class="hj-detail__box">
            <p class="hj-label hj-dt-where-lbl">Giờ mở cửa</p>
            <p class="hj-detail__txt hj-dt-where"></p>
          </div>
          <div class="hj-detail__box">
            <p class="hj-label">Chi phí tham khảo</p>
            <p class="hj-detail__txt hj-dt-price"></p>
          </div>
        </div>
        <div class="hj-detail__box hj-dt-addr-grp">
          <p class="hj-label">Địa chỉ</p>
          <p class="hj-detail__txt hj-dt-addr"></p>
        </div>
        <div class="hj-detail__box hj-dt-member-box" hidden></div>
        <div class="hj-icard__quota hj-dt-quota" hidden></div>
        <label class="hj-detail__box">
          <span class="hj-label">Viết lên bưu thiếp kỷ niệm</span>
          <textarea class="hj-dt-note" maxlength="140" rows="2" placeholder="Ghi vài dòng cảm nhận tại phố cổ…"></textarea>
        </label>
        <footer class="hj-detail__foot"></footer>
      </div>
    </aside>
  `;
}

export function initDestinationFrames({
  root,
  scroller = null,
  content = null,
  mode = 'hero',
  destinations,
  destination = null,
  initialStageIndex = 0,
  deepLink = null,
  userState = {},
  onFinish = () => {},
  onHeroActiveChange = () => {},
  onDestChange = () => {},
  onSponsoredImpression = () => {},
  onNavigate = () => {}
} = {}) {
  const noopCtrl = {
    destroy() {},
    scrollToSection() {},
    selectLandmark() {},
    selectDish() {},
    dismissSelection() {},
    refreshUserState() {},
    setQualityTier() {}
  };
  if (!root || typeof window === 'undefined') return noopCtrl;

  const isHero = mode !== 'page';
  const { gsap, ScrollTrigger } = ensureGsapRegistered();
  const reduceMotion = isReducedMotion();
  const D = destination
    ? [destination]
    : Array.isArray(destinations) && destinations.length
      ? destinations
      : TRIP.destinations;
  const params = new URLSearchParams(window.location.search);
  const startStageIndex = Math.max(
    0,
    Math.min(
      D.length - 1,
      deepLink && typeof deepLink.destIndex === 'number' ? deepLink.destIndex : initialStageIndex
    )
  );
  let currentUserState = { ...userState };
  let qualitySpec = resolveInitialQualityProfile();

  let introSeen = false;
  try { introSeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1'; } catch {}
  const skipIntro = !isHero || introSeen || params.get('skipIntro') === '1' || Boolean(deepLink);

  root.classList.add('hj-root');
  if (!isHero) root.classList.add('hj-root--page');
  if (qualitySpec.tier === 'low') root.classList.add('hj-q-low');
  if (!skipIntro) root.classList.add('hj-is-loading');

  root.innerHTML = buildMarkup({ mode: isHero ? 'hero' : 'page', skipIntro });

  // 1 shared Lenis instance (smooth wheel desktop only, native momentum on touch)
  const lenis = getSiteLenis({
    wrapper: scroller || window,
    content: content || null,
    duration: 1.15
  });
  if (isHero && !skipIntro) lenis.stop(); else lenis.start();

  // Remove any stale overlays before mounting new singletons
  document.querySelectorAll('.hj-cursor, .hj-petals').forEach(el => el.remove());

  const finePointer = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
  let cursor = null;
  let mx = window.innerWidth / 2, my = window.innerHeight / 2, cx = mx, cy = my;
  const cursorView = on => cursor && cursor.classList.toggle('is-view', Boolean(on));

  const titleEl = $('.hj-title', root), litEl = $('.hj-title-lit', root);
  const heroGlow = {
    spot(x, y) {
      if (!titleEl || !litEl) return;
      const r = titleEl.getBoundingClientRect();
      litEl.style.setProperty('--mx', `${x - r.left}px`);
      litEl.style.setProperty('--my', `${y - r.top}px`);
    },
    sweep(d) {
      return new Promise(res => {
        if (!titleEl) { res(); return; }
        const r = titleEl.getBoundingClientRect(), o = { x: r.left };
        gsap.to(o, {
          x: r.right,
          duration: d,
          ease: 'sine.inOut',
          onUpdate: () => heroGlow.spot(o.x, r.top + r.height / 2),
          onComplete: res
        });
      });
    }
  };

  let onWindowPointerMove = null;
  if (finePointer) {
    cursor = document.createElement('div');
    cursor.className = 'hj-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<span>Xem</span>';
    document.body.appendChild(cursor);

    onWindowPointerMove = e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mx = e.clientX;
      my = e.clientY;
      cursor.classList.add('is-on');
      if (!root.classList.contains('hj-is-auto')) heroGlow.spot(e.clientX, e.clientY);
    };
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  }

  let petals = null;
  let petalsCanvas = null;
  if (qualitySpec.maxPetals > 0) {
    petalsCanvas = document.createElement('canvas');
    petalsCanvas.className = 'hj-petals';
    petalsCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(petalsCanvas);
    petals = createPetals(petalsCanvas, qualitySpec.maxPetals);
  }

  const userBarEl = $('.hj-userbar', root);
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
      <span class="hj-userbar__greet">Xin chào <strong>${escapeHtml(currentUserState.userName)}</strong>${badgeTxt}, chọn điểm đến để khởi hành</span>
      <button type="button" class="hj-btn hj-userbar__link hj-my-trips-btn">Lịch trình của bạn</button>
    `;
  }
  renderUserBar();

  const onUserBarClick = e => {
    const btn = e.target.closest('.hj-my-trips-btn');
    if (btn) {
      e.stopPropagation();
      onNavigate({ type: 'my-trips' });
    }
  };
  userBarEl?.addEventListener('click', onUserBarClick);

  // Synchronized detail drawer + body scroll lock cleanly managed
  function lockPageScroll(locked) {
    if (locked) {
      lenis.stop();
      if (typeof document !== 'undefined') document.body.style.overflow = 'hidden';
    } else {
      lenis.start();
      if (typeof document !== 'undefined') document.body.style.overflow = '';
    }
  }

  let framesCtrl = null;
  const detailEl = $('.hj-detail', root);
  if (detailEl && document.body) {
    document.body.appendChild(detailEl);
  }
  const detail = createDetail({
    el: detailEl,
    inertTargets: Array.from(root.children),
    getUserState: () => currentUserState,
    onOpen: () => {
      lockPageScroll(true);
      framesCtrl?.setPaused(true);
    },
    onClose: () => {
      lockPageScroll(false);
      framesCtrl?.setPaused(false);
    },
    onAction: action => onNavigate(action)
  });

  const infoCard = $('.hj-icard', root);
  let activeSelection = null, cardTl = null, journey = null;
  const seenSponsoredIds = new Set();
  const isCompactViewport = () => window.matchMedia('(max-width: 767px)').matches;

  function trackSponsored(item) {
    if (item?.isSponsored && item.campaignId && !seenSponsoredIds.has(item.campaignId)) {
      seenSponsoredIds.add(item.campaignId);
      onSponsoredImpression(item.campaignId);
    }
  }

  function formatMemberSummary(item, dest, isDish) {
    if (item.isPlaceholder) return 'Đang cập nhật';
    if (isDish || !dest) return item.price || '—';
    const topTour = dest.tours?.[0];
    if (!topTour || !(currentUserState.discountPercent > 0)) return item.price || '—';
    const discounted = `${Math.round(topTour.memberPrice).toLocaleString('vi-VN')}₫`;
    return `${item.price || ''} · Hội viên -${currentUserState.discountPercent}% từ ${discounted}`.replace(/^ · /, '');
  }

  function renderCardActions(item, kind) {
    const actionsEl = $('.hj-icard__actions', infoCard);
    const quotaEl = $('.hj-ic-quota', infoCard);
    if (quotaEl) {
      quotaEl.hidden = true;
      quotaEl.innerHTML = '';
    }
    if (!actionsEl) return;

    if (item.isPlaceholder) {
      actionsEl.innerHTML = `
        <button class="hj-btn hj-btn--light" type="button" data-hj-card="itinerary">Hỏi AI về điểm đến</button>
        <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="tours">Xem tour cùng tỉnh</button>
      `;
      return;
    }

    if (item.isSponsored) {
      actionsEl.innerHTML = `
        <button class="hj-btn hj-btn--accent" type="button" data-hj-card="sponsored">Xem ưu đãi tài trợ</button>
        <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="map">Xem trên bản đồ</button>
        <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="more">Chi tiết</button>
      `;
      return;
    }

    const aiLabel = currentUserState.isVip
      ? 'Mở VIP Concierge'
      : currentUserState.isPremium
        ? 'Lên lịch trình VIP'
        : 'Lên lịch trình AI';

    if (kind === 'dish') {
      actionsEl.innerHTML = `
        <button class="hj-btn hj-btn--light" type="button" data-hj-card="itinerary">${aiLabel}</button>
        <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="tours">Xem tour</button>
        <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="more">Chi tiết</button>
      `;
      return;
    }

    actionsEl.innerHTML = `
      <button class="hj-btn hj-btn--light" type="button" data-hj-card="map">Xem trên bản đồ</button>
      <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="itinerary">${aiLabel}</button>
      <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="ai-heritage">Hỏi AI về di sản này</button>
      <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="tours">Xem tour</button>
      <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="hotels">Xem khách sạn</button>
      <button class="hj-btn hj-btn--line-light" type="button" data-hj-card="more">Chi tiết</button>
    `;
  }

  function showCard(item, kind) {
    if (cardTl) cardTl.kill();
    gsap.killTweensOf(infoCard);
    if (!item) {
      activeSelection = null;
      if (isCompactViewport()) lockPageScroll(false);
      gsap.to(infoCard, {
        opacity: 0,
        y: 10,
        duration: 0.22,
        ease: 'power2.in',
        onComplete: () => { infoCard.hidden = true; infoCard.style.transform = ''; }
      });
      return;
    }

    trackSponsored(item);
    const dest = activeSelection?.dest || (journey ? journey.current : D[startStageIndex] || D[0]);
    const isDish = kind === 'dish';
    const wasHidden = infoCard.hidden;
    infoCard.hidden = false;
    infoCard.classList.toggle('is-left', !isDish);
    infoCard.classList.toggle('is-right', isDish);
    if (isCompactViewport()) lockPageScroll(true);

    const fill = () => {
      $('.hj-icard__kicker', infoCard).textContent = item.isSponsored
        ? `${dest.key} · ${item.sponsoredBadge || 'Tài trợ'}`
        : `${dest.key} · ${isDish ? 'Ẩm thực đặc sản' : 'Thắng cảnh di sản'}`;
      $('.hj-icard__name', infoCard).textContent = item.name;
      $('.hj-icard__short', infoCard).textContent = item.short;
      $('.hj-icard__story', infoCard).textContent = isDish ? item.taste : item.history;

      $('.hj-ic-row-hours', infoCard).hidden = isDish;
      if (!isDish) $('.hj-ic-hours', infoCard).textContent = item.hours || '';

      $('.hj-ic-price', infoCard).textContent = formatMemberSummary(item, dest, isDish);
      $('.hj-ic-where-lbl', infoCard).textContent = isDish ? 'Ăn ở đâu' : 'Địa chỉ';
      $('.hj-ic-where', infoCard).textContent = isDish ? (item.whereToEat || '') : (item.address || '');
      renderCardActions(item, kind);
    };

    const yPct = isCompactViewport() ? 0 : -50;
    const xPct = !isCompactViewport() && window.innerWidth <= 1024 ? -50 : 0;
    cardTl = gsap.timeline();
    if (wasHidden) {
      fill();
      cardTl
        .set(infoCard, { opacity: 1, xPercent: xPct, yPercent: yPct, y: 0 })
        .fromTo(
          infoCard.children,
          { opacity: 0 },
          { opacity: 1, duration: 0.18, ease: 'power2.out', clearProps: 'transform' }
        );
    } else {
      fill();
      cardTl
        .set(infoCard, { opacity: 1, xPercent: xPct, yPercent: yPct, y: 0 })
        .fromTo(
          infoCard.children,
          { opacity: 0.65 },
          { opacity: 1, duration: 0.14, ease: 'power2.out', clearProps: 'transform' }
        );
    }
  }

  let destroyed = false;
  const startDest = D[startStageIndex] || D[0];
  const leftMobile = createMobileRow({
    box: $('.hj-left-mobile', root),
    side: 'left',
    kindLabel: 'thắng cảnh',
    items: startDest.landmarks,
    onPick: i => selectLandmark(i)
  });
  const rightMobile = createMobileRow({
    box: $('.hj-right-mobile', root),
    side: 'right',
    kindLabel: 'ẩm thực',
    items: startDest.dishes,
    onPick: i => selectDish(i)
  });

  // Setup SINGLE frames controller (1 shared WebGLRenderer for desktop high/medium OR flat-DOM for low/mobile)
  const stageCanvas = $('.hj-stage-gl', root);
  const leftFlatBox = $('.hj-rail-flat--left', root);
  const rightFlatBox = $('.hj-rail-flat--right', root);
  const leftA11yBox = $('.hj-left-a11y', root);
  const rightA11yBox = $('.hj-right-a11y', root);

  const flatFallback = () => {
    stageCanvas.hidden = true;
    leftA11yBox.hidden = true;
    rightA11yBox.hidden = true;
    leftFlatBox.hidden = false;
    rightFlatBox.hidden = false;
    return createDualFlatFrames({
      leftContainer: leftFlatBox,
      rightContainer: rightFlatBox,
      leftItems: startDest.landmarks,
      rightItems: startDest.dishes,
      onPickLeft: i => selectLandmark(i),
      onPickRight: i => selectDish(i),
      onLand: (x, y) => petals && petals.burst(x, y, 18, 0.7)
    });
  };

  let realFramesImpl = null;
  let glVisible = true;
  let glPaused = false;

  const framesProxy = {
    attach(impl) {
      realFramesImpl = impl;
      impl?.setVisible(glVisible);
      impl?.setPaused(glPaused);
    },
    step: (elapsed, dt) => realFramesImpl?.step?.(elapsed, dt),
    resize: () => realFramesImpl?.resize?.(),
    setVisible(v) { glVisible = v; realFramesImpl?.setVisible?.(v); },
    setPaused(p) { glPaused = p; realFramesImpl?.setPaused?.(p); },
    applyQuality: spec => realFramesImpl?.applyQuality?.(spec),
    setScrollPush: acc => realFramesImpl?.setScrollPush?.(acc),
    present: (sideKey, idx) => realFramesImpl?.present?.(sideKey, idx),
    flyOut: () => {
      realFramesImpl?.flyOut?.('left');
      realFramesImpl?.flyOut?.('right');
    },
    dropIn: (l, r) => {
      realFramesImpl?.dropIn?.('left', normalizeRailItems(l, 'thắng cảnh'));
      realFramesImpl?.dropIn?.('right', normalizeRailItems(r, 'ẩm thực'));
    },
    destroy: () => realFramesImpl?.destroy?.()
  };

  if (!qualitySpec.allowWebGL || isCompactViewport()) {
    framesProxy.attach(flatFallback());
  } else {
    import('./frames3d.js')
      .then(({ createDualFrames3D }) => {
        if (destroyed) return;
        const instance = createDualFrames3D({
          rootEl: root,
          canvas: stageCanvas,
          leftA11yBox,
          rightA11yBox,
          leftItems: normalizeRailItems(startDest.landmarks, 'thắng cảnh'),
          rightItems: normalizeRailItems(startDest.dishes, 'ẩm thực'),
          qualitySpec,
          onHoverSide: hovering => cursorView(hovering),
          onPickLeft: i => selectLandmark(i),
          onPickRight: i => selectDish(i),
          onOutside: () => dismissSelection(),
          onLand: (x, y) => petals && petals.burst(x, y, 20, 0.78)
        });
        framesProxy.attach(instance);
      })
      .catch(err => {
        if (destroyed) return;
        console.warn('WebGL 3D không khả dụng, chuyển sang DOM phẳng:', err);
        framesProxy.attach(flatFallback());
      });
  }
  framesCtrl = framesProxy;

  function dismissSelection() {
    framesCtrl.present('left', -1);
    framesCtrl.present('right', -1);
    leftMobile.mark(-1);
    rightMobile.mark(-1);
    showCard(null);
  }

  function selectLandmark(i, opts = {}) {
    const dest = journey ? journey.current : D[startStageIndex] || D[0];
    const list = normalizeRailItems(dest.landmarks, 'thắng cảnh');
    if (i < 0 || !list[i]) { dismissSelection(); return; }
    if (opts.toggle !== false && activeSelection?.kind === 'landmark' && activeSelection.index === i) {
      dismissSelection();
      return;
    }
    rightMobile.mark(-1);
    activeSelection = { kind: 'landmark', index: i, item: list[i], dest };
    framesCtrl.present('left', i);
    leftMobile.mark(i);
    showCard(list[i], 'landmark');
  }

  function selectDish(i, opts = {}) {
    const dest = journey ? journey.current : D[startStageIndex] || D[0];
    const list = normalizeRailItems(dest.dishes, 'ẩm thực');
    if (i < 0 || !list[i]) { dismissSelection(); return; }
    if (opts.toggle !== false && activeSelection?.kind === 'dish' && activeSelection.index === i) {
      dismissSelection();
      return;
    }
    leftMobile.mark(-1);
    activeSelection = { kind: 'dish', index: i, item: list[i], dest };
    framesCtrl.present('right', i);
    rightMobile.mark(i);
    showCard(list[i], 'dish');
  }

  const onCloseCardClick = e => { e.stopPropagation(); dismissSelection(); };
  $('.hj-icard__x', infoCard).addEventListener('click', onCloseCardClick);

  // Swipe-down gesture on mobile infoCard bottom sheet closes it cleanly
  let sheetStartY = 0;
  const onCardTouchStart = e => {
    sheetStartY = e.touches?.[0]?.clientY ?? 0;
  };
  const onCardTouchEnd = e => {
    const endY = e.changedTouches?.[0]?.clientY ?? 0;
    if (infoCard.scrollTop <= 0 && endY - sheetStartY > 56) {
      dismissSelection();
    }
  };
  infoCard.addEventListener('touchstart', onCardTouchStart, { passive: true });
  infoCard.addEventListener('touchend', onCardTouchEnd, { passive: true });

  const onCardActionClick = e => {
    const btn = e.target.closest('[data-hj-card]');
    if (!btn) return;
    e.stopPropagation();
    const typeKey = btn.dataset.hjCard;
    const dest = activeSelection?.dest || (journey ? journey.current : D[startStageIndex] || D[0]);
    const item = activeSelection?.item;
    if (typeKey === 'more') {
      if (activeSelection) detail.open(activeSelection.item, activeSelection.kind, dest);
      return;
    }
    if ((typeKey === 'itinerary' || typeKey === 'ai-heritage') && currentUserState.aiQuotaAllowed === false) {
      const quotaEl = $('.hj-ic-quota', infoCard);
      if (quotaEl) {
        quotaEl.hidden = false;
        quotaEl.innerHTML = `
          <span>${escapeHtml(currentUserState.aiQuotaMessage || 'Bạn đã dùng hết 10 lượt AI miễn phí hôm nay.')}</span>
          <button type="button" class="hj-btn hj-btn--accent" data-hj-card="subscriptions">Nâng cấp gói</button>
        `;
      }
      return;
    }
    onNavigate({
      type: typeKey,
      dest: dest.slug,
      destName: dest.key,
      query: dest.tourQuery,
      province: dest.province,
      itemName: item?.name || dest.key,
      placeId: item?.placeId ?? dest.leadPlaceId,
      latitude: item?.latitude ?? null,
      longitude: item?.longitude ?? null,
      mapUrl: item?.mapUrl,
      campaignId: item?.campaignId,
      targetKind: item?.targetKind,
      targetId: item?.targetId
    });
  };
  infoCard.addEventListener('click', onCardActionClick);

  const stageEl = $('.hj-stage', root);
  const onStageClick = () => { if (activeSelection) dismissSelection(); };
  stageEl.addEventListener('click', onStageClick);

  const onEscCard = e => {
    if (e.key === 'Escape' && !detail.isOpen && activeSelection) dismissSelection();
  };
  window.addEventListener('keydown', onEscCard);

  // Adaptive quality live downgrade + pause triggers
  const fpsMonitor = createFpsMonitor(qualitySpec.tier, nextSpec => {
    qualitySpec = nextSpec;
    root.classList.toggle('hj-q-low', nextSpec.tier === 'low');
    framesCtrl.applyQuality(nextSpec);
    journey?.applyQuality?.(nextSpec);
    petals?.setMaxParticles(nextSpec.maxPetals);
    if (nextSpec.tier === 'low' && stageCanvas && !stageCanvas.hidden) {
      framesCtrl.destroy();
      framesCtrl.attach(flatFallback());
    }
  });

  // Pause rendering when tab hidden or offscreen
  const onVisibilityChange = () => {
    const hidden = document.hidden;
    framesCtrl.setPaused(hidden || detail.isOpen);
    if (!hidden) fpsMonitor.resetWindow();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  const stageIO = new IntersectionObserver(
    ([entry]) => {
      if (destroyed) return;
      framesCtrl.setVisible(Boolean(entry?.isIntersecting));
      if (entry?.isIntersecting) fpsMonitor.resetWindow();
    },
    { threshold: 0.05 }
  );
  stageIO.observe(stageEl);

  // Unified GSAP ticker clock (single clock driving cursor ease + Three.js + petals + FPS monitor)
  const tickerFn = (timeSec, deltaMs) => {
    if (destroyed) return;
    const dtSec = (deltaMs || 16.6) / 1000;
    const nowMs = performance.now();
    fpsMonitor.sample(nowMs, dtSec);
    if (cursor) {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    }
    framesCtrl.step(timeSec, dtSec);
    petals?.step(dtSec);
  };
  gsap.ticker.add(tickerFn);

  // Debounced resize / orientationchange -> single ScrollTrigger.refresh()
  let resizeTimer = 0;
  const onViewportResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (destroyed) return;
      framesCtrl.resize();
      if (isHero) ScrollTrigger.refresh();
    }, 250);
  };
  window.addEventListener('resize', onViewportResize);
  window.addEventListener('orientationchange', onViewportResize);

  // Stage orchestration: Full Pinned Journey for mode="hero", Lightweight Static Stage for mode="page"
  let thread = null;
  let tour = null;
  let pageTouchCleanup = null;

  if (isHero) {
    try {
      if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
      ScrollTrigger.clearScrollMemory?.();
    } catch {}
    if (deepLink || startStageIndex === 0) {
      if (scroller && scroller !== window) scroller.scrollTop = 0;
      else window.scrollTo(0, 0);
    }
    thread = createThread({
      root,
      destinations: D,
      onSelect: i => journey && lenis.scrollTo(journey.posOf(i), { duration: 1.05 })
    });

    const handleHeroActive = active => {
      if (cursor) cursor.classList.toggle('is-hidden', !active);
      onHeroActiveChange(active);
    };

    journey = createJourney({
      root,
      scroller,
      destinations: D,
      initialIndex: startStageIndex,
      qualitySpec,
      lenis,
      petals,
      frames: framesProxy,
      leftMobile,
      rightMobile,
      thread,
      onHeroActiveChange: handleHeroActive,
      onDestChange: (index, dest) => {
        onDestChange(index, dest);
        if (dest?.sponsoredCampaign?.id) {
          trackSponsored({ isSponsored: true, campaignId: dest.sponsoredCampaign.id });
        }
      },
      onFinish,
      onDismissCard: () => dismissSelection()
    });

    // Mobile vertical swipe flick travels to next/prev hero destination
    let touchStartY = 0;
    let touchStartX = 0;
    const onHeroTouchStart = e => {
      if (e.target.closest('.hj-mrail, .hj-icard, .hj-detail')) return;
      touchStartY = e.touches?.[0]?.clientY ?? 0;
      touchStartX = e.touches?.[0]?.clientX ?? 0;
    };
    const onHeroTouchEnd = e => {
      if (!touchStartY || detail.isOpen || activeSelection) return;
      const dy = (e.changedTouches?.[0]?.clientY ?? touchStartY) - touchStartY;
      const dx = (e.changedTouches?.[0]?.clientX ?? touchStartX) - touchStartX;
      touchStartY = 0;
      if (Math.abs(dy) > 56 && Math.abs(dy) > Math.abs(dx) * 1.4 && journey) {
        const nextIdx = dy < 0 ? Math.min(D.length - 1, journey.index + 1) : Math.max(0, journey.index - 1);
        if (nextIdx !== journey.index) {
          lenis.scrollTo(journey.posOf(nextIdx), { duration: 0.9, force: true });
        }
      }
    };
    stageEl.addEventListener('touchstart', onHeroTouchStart, { passive: true });
    stageEl.addEventListener('touchend', onHeroTouchEnd, { passive: true });
    pageTouchCleanup = () => {
      stageEl.removeEventListener('touchstart', onHeroTouchStart);
      stageEl.removeEventListener('touchend', onHeroTouchEnd);
    };

    tour = createTour({
      root,
      lenis,
      journey,
      destinations: D,
      selectLandmark,
      selectDish,
      dismissSelection,
      detail,
      heroGlow,
      onFinish
    });
  } else {
    // mode === 'page': populate single destination stage cleanly without pin or intro
    const d = startDest;
    const bgImg = $('.hj-bg-main', root);
    applyImageSource(bgImg, d.bg, { isBackground: true, eager: true });
    bgImg.alt = d.key;
    stageEl.style.setProperty('--accent', d.accent || 'var(--color-accent)');
    stageEl.style.setProperty('--hj-accent', d.accent || 'var(--color-accent)');
    $('.hj-region', root).textContent = d.region;
    $('.hj-line', root).textContent = d.line;
    $('.hj-title-base', root).textContent = d.key.toUpperCase();
    $('.hj-title-lit', root).textContent = d.key.toUpperCase();
    if (d?.sponsoredCampaign?.id) {
      trackSponsored({ isSponsored: true, campaignId: d.sponsoredCampaign.id });
    }
    onHeroActiveChange(false);
  }

  let introTl = null;
  let rainCall = null;
  let initialFocusCall = null;

  function scheduleRain(remaining) {
    if (destroyed || remaining <= 0 || !petals) return;
    petals.rain(1);
    rainCall = gsap.delayedCall(0.24, () => scheduleRain(remaining - 1));
  }

  function playIntro() {
    const intro = $('.hj-intro', root);
    if (!intro) {
      root.classList.remove('hj-is-loading');
      lenis.start();
      ScrollTrigger.refresh();
      thread?.build();
      return;
    }

    const hole = { r: 0 };
    const baseChars = $$('.hj-title-base .hj-ch', root);
    const litChars = $$('.hj-title-lit .hj-ch', root);

    introTl = gsap.timeline();
    introTl
      .to($('.hj-intro__ring circle', intro), { strokeDashoffset: 0, duration: 1.05, ease: 'power2.inOut' })
      .to($$('.hj-intro__mono > *', intro), { opacity: 1, y: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out' }, '-=.5')
      .to($('.hj-intro__line', intro), { opacity: 1, duration: 0.45 }, '-=.3')
      .to([$('.hj-intro__mono', intro), $('.hj-intro__line', intro)], { opacity: 0, scale: 0.92, duration: 0.4, ease: 'power2.in' }, '+=.2')
      .add(() => petals?.burst(window.innerWidth / 2, window.innerHeight / 2, 34, 1.0))
      .to(
        hole,
        {
          r: Math.hypot(window.innerWidth, window.innerHeight) * 0.62,
          duration: 1.18,
          ease: 'expo.inOut',
          onUpdate: () => {
            const m = `radial-gradient(circle at 50% 50%, transparent ${hole.r}px, #000 ${hole.r + 1.5}px)`;
            intro.style.webkitMaskImage = m;
            intro.style.maskImage = m;
          }
        },
        '-=.12'
      )
      .to($('.hj-intro__ring', intro), { scale: 6.5, opacity: 0, duration: 1.18, ease: 'expo.inOut' }, '<')
      .from(baseChars, { yPercent: 100, opacity: 0, rotate: 5, duration: 0.95, stagger: 0.04, ease: 'expo.out' }, '<0.2')
      .from(litChars, { yPercent: 100, opacity: 0, rotate: 5, duration: 0.95, stagger: 0.04, ease: 'expo.out' }, '<')
      .from($$('.hj-region, .hj-line, .hj-hint, .hj-scroll, .hj-jrail', root), { opacity: 0, y: 16, duration: 0.65, stagger: 0.04, ease: 'power3.out' }, '-=0.6')
      .add(() => {
        if (destroyed) return;
        try { window.sessionStorage.setItem(INTRO_SESSION_KEY, '1'); } catch {}
        intro.remove();
        root.classList.remove('hj-is-loading');
        lenis.start();
        ScrollTrigger.refresh();
        thread?.build();
        scheduleRain(8);
        if (params.get('auto') === '1' && tour) setTimeout(tour.start, 600);
      }, '>');

    if (reduceMotion) introTl.timeScale(3);
  }

  function applyInitialFocus() {
    if (isHero && journey) {
      if (deepLink) {
        const targetPos = startStageIndex > 0 ? journey.posOf(startStageIndex) : 0;
        const enforcePos = () => {
          if (destroyed) return;
          journey.lockInitial?.();
          if (scroller && scroller !== window) scroller.scrollTop = targetPos;
          else window.scrollTo(0, targetPos);
          lenis.scrollTo(targetPos, { immediate: true, force: true });
          ScrollTrigger.update();
          journey.setDest(startStageIndex, true);
          journey.unlockInitial?.();
        };
        enforcePos();
        requestAnimationFrame(() => requestAnimationFrame(enforcePos));
      } else if (startStageIndex > 0) {
        lenis.scrollTo(journey.posOf(startStageIndex), { immediate: true, force: true });
      }
    }
    if (deepLink && typeof deepLink.itemIndex === 'number' && deepLink.itemIndex >= 0) {
      initialFocusCall?.kill();
      initialFocusCall = gsap.delayedCall(0.12, () => {
        if (destroyed) return;
        if (deepLink.kind === 'dish') selectDish(deepLink.itemIndex, { toggle: false });
        else selectLandmark(deepLink.itemIndex, { toggle: false });
      });
    }
  }

  const startReady = () => {
    if (destroyed) return;
    if (isHero && deepLink && scroller && scroller !== window) {
      scroller.scrollTop = 0;
    }
    if (isHero) ScrollTrigger.refresh();
    if (skipIntro) {
      thread?.build();
      applyInitialFocus();
      if (isHero && params.get('auto') === '1' && tour) setTimeout(tour.start, 450);
    } else {
      playIntro();
    }
  };

  if (document.fonts?.ready) {
    Promise.race([
      document.fonts.ready,
      new Promise(resolve => setTimeout(resolve, 180))
    ]).then(startReady);
  } else {
    startReady();
  }

  function scrollToSection(targetId) {
    if (!targetId || targetId === 'top') {
      lenis.scrollTo(0, { duration: 1.05 });
      return;
    }
    const targetEl = document.getElementById(targetId) || $(targetId);
    if (targetEl) lenis.scrollTo(targetEl, { duration: 1.15, offset: -84 });
  }

  return {
    scrollToSection,
    selectLandmark,
    selectDish,
    dismissSelection,
    refreshUserState(nextUserState = {}) {
      currentUserState = { ...nextUserState };
      renderUserBar();
      if (activeSelection) showCard(activeSelection.item, activeSelection.kind);
      detail.refreshUserState();
    },
    syncData(nextList, deepLinkAfter = null) {
      if (destroyed || !Array.isArray(nextList) || !nextList.length) return;
      initialFocusCall?.kill();
      initialFocusCall = null;
      const curIdx = journey ? Math.max(0, journey.index) : startStageIndex;
      const prevDest = D[Math.max(0, Math.min(D.length - 1, curIdx))];
      const prevSig = prevDest
        ? JSON.stringify([prevDest.landmarks.map(x => `${x.id}:${x.img}`), prevDest.dishes.map(x => `${x.id}:${x.img}`), prevDest.line])
        : '';
      D.splice(0, D.length, ...nextList);
      const targetDestIdx =
        deepLinkAfter && typeof deepLinkAfter.destIndex === 'number' && deepLinkAfter.destIndex >= 0
          ? deepLinkAfter.destIndex
          : curIdx;
      const safeIdx = Math.max(0, Math.min(D.length - 1, targetDestIdx));
      const d = D[safeIdx];
      if (!d) return;
      if (deepLinkAfter && typeof deepLinkAfter.destIndex === 'number' && deepLinkAfter.destIndex >= 0 && isHero && journey) {
        const targetPos = safeIdx > 0 ? journey.posOf(safeIdx) : 0;
        if (scroller && scroller !== window) scroller.scrollTop = targetPos;
        else window.scrollTo(0, targetPos);
        lenis.scrollTo(targetPos, { immediate: true, force: true });
        journey.setDest(safeIdx, true);
      }
      const nextSig = JSON.stringify([d.landmarks.map(x => `${x.id}:${x.img}`), d.dishes.map(x => `${x.id}:${x.img}`), d.line]);
      if (nextSig !== prevSig) {
        stageEl.style.setProperty('--accent', d.accent || 'var(--color-accent)');
        stageEl.style.setProperty('--hj-accent', d.accent || 'var(--color-accent)');
        $('.hj-region', root).textContent = d.region;
        $('.hj-line', root).textContent = d.line;
        framesCtrl.dropIn(d.landmarks, d.dishes);
        leftMobile.dropIn(d.landmarks);
        rightMobile.dropIn(d.dishes);
      }
      if (d?.sponsoredCampaign?.id) {
        trackSponsored({ isSponsored: true, campaignId: d.sponsoredCampaign.id });
      }
      if (
        deepLinkAfter &&
        typeof deepLinkAfter.itemIndex === 'number' &&
        deepLinkAfter.itemIndex >= 0
      ) {
        if (deepLinkAfter.kind === 'dish') selectDish(deepLinkAfter.itemIndex, { toggle: false });
        else selectLandmark(deepLinkAfter.itemIndex, { toggle: false });
      } else if (activeSelection) {
        if (activeSelection.kind === 'dish') selectDish(activeSelection.index, { toggle: false });
        else selectLandmark(activeSelection.index, { toggle: false });
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimeout(resizeTimer);
      initialFocusCall?.kill();
      rainCall?.kill();
      introTl?.kill();
      cardTl?.kill();
      gsap.killTweensOf(infoCard);
      gsap.ticker.remove(tickerFn);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onViewportResize);
      window.removeEventListener('orientationchange', onViewportResize);
      window.removeEventListener('keydown', onEscCard);
      if (onWindowPointerMove) window.removeEventListener('pointermove', onWindowPointerMove);
      userBarEl?.removeEventListener('click', onUserBarClick);
      $('.hj-icard__x', infoCard)?.removeEventListener('click', onCloseCardClick);
      infoCard.removeEventListener('touchstart', onCardTouchStart);
      infoCard.removeEventListener('touchend', onCardTouchEnd);
      infoCard.removeEventListener('click', onCardActionClick);
      stageEl.removeEventListener('click', onStageClick);
      pageTouchCleanup?.();
      stageIO.disconnect();
      tour?.destroy();
      detail.destroy();
      journey?.destroy();
      thread?.destroy();
      framesCtrl.destroy();
      leftMobile.destroy();
      rightMobile.destroy();
      petals?.destroy();
      detailEl?.remove();
      document.querySelectorAll('.hj-cursor, .hj-petals').forEach(el => el.remove());
      lockPageScroll(false);
      lenis.unbind(scroller || window);
      onHeroActiveChange(false);
      root.innerHTML = '';
      root.className = '';
    }
  };
}
