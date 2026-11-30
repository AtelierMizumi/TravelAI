/* =====================================================================
   FLAT-DOM DUAL-RAIL FALLBACK ENGINE (?flat=1, coarse touch, or no WebGL)
   Implements the same dual-rail contract as createDualFrames3D:
   present(side, idx), flyOut(side), dropIn(side, items), getPresented, destroy()
   ===================================================================== */
import { resolveResponsiveAsset } from './images.js';
import { escapeHtml } from './utils.js';

export function makeUpdatingPlaceholder(kindLabel) {
  return {
    id: `updating-${kindLabel}`,
    name: 'Đang cập nhật',
    img: '',
    isPlaceholder: true,
    short: `Dữ liệu ${kindLabel} cho điểm đến này đang được đội ngũ TravelAI bổ sung.`,
    desc: 'Bạn vẫn có thể xem bản đồ, hỏi trợ lý AI hoặc đặt tour/khách sạn trong tỉnh bên dưới.',
    history: 'Nội dung di sản sẽ tự động hiển thị ngay khi được thêm từ hệ thống.',
    taste: 'Đặc sản địa phương đang được cập nhật từ dữ liệu vùng miền.',
    hours: 'Đang cập nhật',
    price: 'Đang cập nhật',
    whereToEat: 'Đang cập nhật',
    address: 'Việt Nam'
  };
}

export function normalizeRailItems(items, kindLabel) {
  const valid = (Array.isArray(items) ? items : []).filter(Boolean);
  if (valid.length > 0) return valid;
  return [makeUpdatingPlaceholder(kindLabel)];
}

export function shouldUseFlatFrames({
  search = typeof window !== 'undefined' ? window.location?.search || '' : '',
  forceFlat = false,
  viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280,
  coarsePointer = false,
  webglSupported = true
} = {}) {
  if (forceFlat || !webglSupported) return true;
  try {
    const params = new URLSearchParams(search);
    if (params.get('flat') === '1') return true;
  } catch {
    // ignore malformed query string
  }
  if (viewportWidth < 768) return true;
  if (coarsePointer && viewportWidth < 1024) return true;
  return false;
}

export function renderFrameImgMarkup(it, variant = 'desktop') {
  const cls = variant === 'mobile' ? 'hj-mframe__img' : 'hj-pframe__img';
  if (it.isPlaceholder || !it.img) {
    return `<span class="${cls}" aria-hidden="true" style="display:grid;place-items:center;padding:8px;font-size:11px;color:var(--hero-frame-ink, #2B2118);opacity:0.75;">Đang cập nhật ảnh</span>`;
  }
  const asset = resolveResponsiveAsset(it.img, it.name);
  const sizes = variant === 'mobile' ? '44vw' : '(max-width:767px) 44vw, 18vw';
  const srcsetAttr = asset.srcset ? ` srcset="${escapeHtml(asset.srcset)}" sizes="${sizes}"` : '';
  const blurBg =
    variant !== 'mobile' && asset.blurSrc
      ? ` style="background-image:url('${escapeHtml(asset.blurSrc)}');background-size:cover"`
      : '';
  return `<span class="${cls}"${blurBg}><img src="${escapeHtml(asset.src)}"${srcsetAttr} alt="${escapeHtml(it.name)}" loading="lazy" decoding="async"></span>`;
}

function markPressed(container, activeIdx) {
  if (!container) return;
  container.querySelectorAll('[data-i]').forEach((el) => {
    const on = Number(el.dataset.i) === activeIdx;
    el.classList.toggle('is-on', on);
    el.setAttribute('aria-pressed', String(on));
  });
}

export function createDualFlatFrames({
  rootEl = null,
  leftContainer,
  rightContainer,
  leftItems = [],
  rightItems = [],
  onPickLeft = () => {},
  onPickRight = () => {},
  onLand = () => {}
}) {
  let destroyed = false;
  const state = {
    left: {
      el: leftContainer,
      items: normalizeRailItems(leftItems, 'thắng cảnh'),
      presented: -1,
      onPick: onPickLeft
    },
    right: {
      el: rightContainer,
      items: normalizeRailItems(rightItems, 'ẩm thực'),
      presented: -1,
      onPick: onPickRight
    }
  };

  function syncSelectionClass() {
    const anyPresented = state.left.presented >= 0 || state.right.presented >= 0;
    rootEl?.classList?.toggle('hj-has-selection', anyPresented);
  }

  function renderSide(sideKey) {
    const st = state[sideKey];
    if (!st.el) return;
    const kindLabel = sideKey === 'left' ? 'Thắng cảnh' : 'Ẩm thực';
    st.el.innerHTML = st.items
      .map(
        (it, i) => `
      <button type="button" class="hj-pframe ${it.isSponsored ? 'hj-pframe--sponsored' : ''} ${it.isPlaceholder ? 'hj-pframe--placeholder' : ''}" data-i="${i}" aria-pressed="false" aria-label="${escapeHtml(kindLabel)}: ${escapeHtml(it.name)} — ${escapeHtml(it.short || '')}">
        <span class="hj-pframe__pin" aria-hidden="true"></span>
        ${it.isSponsored ? `<span class="hj-pframe__tag">${escapeHtml(it.sponsoredBadge || 'Tài trợ')}</span>` : ''}
        ${renderFrameImgMarkup(it, 'desktop')}
        <span class="hj-pframe__cap">${escapeHtml(it.name)}</span>
      </button>`
      )
      .join('');
  }

  const onClickLeft = (e) => {
    if (destroyed) return;
    const btn = e.target?.closest?.('[data-i]');
    if (!btn) return;
    e.stopPropagation?.();
    state.left.onPick(Number(btn.dataset.i), btn);
  };

  const onClickRight = (e) => {
    if (destroyed) return;
    const btn = e.target?.closest?.('[data-i]');
    if (!btn) return;
    e.stopPropagation?.();
    state.right.onPick(Number(btn.dataset.i), btn);
  };

  leftContainer?.addEventListener('click', onClickLeft);
  rightContainer?.addEventListener('click', onClickRight);

  renderSide('left');
  renderSide('right');

  function present(sideKey, i) {
    if (destroyed) return;
    const otherSide = sideKey === 'left' ? 'right' : 'left';
    if (i >= 0 && state[otherSide].presented >= 0) {
      state[otherSide].presented = -1;
      markPressed(state[otherSide].el, -1);
    }
    const st = state[sideKey];
    if (!st) return;
    st.presented = i >= 0 && i < st.items.length ? i : -1;
    markPressed(st.el, st.presented);
    syncSelectionClass();

    if (st.presented >= 0) {
      const btn = st.el?.querySelector?.(`[data-i="${st.presented}"]`);
      const rect = btn?.getBoundingClientRect?.() || { left: 240, top: 240, width: 160, height: 180 };
      onLand(rect.left + rect.width / 2, rect.top + rect.height / 2, st.items[st.presented]);
    }
  }

  function flyOut(sideKey) {
    if (destroyed) return;
    present(sideKey, -1);
    state[sideKey]?.el?.classList?.add('is-flying-out');
  }

  function dropIn(sideKey, newItems) {
    if (destroyed) return;
    const kindLabel = sideKey === 'left' ? 'thắng cảnh' : 'ẩm thực';
    const st = state[sideKey];
    if (!st) return;
    st.items = normalizeRailItems(newItems, kindLabel);
    st.presented = -1;
    st.el?.classList?.remove('is-flying-out');
    renderSide(sideKey);
    syncSelectionClass();
  }

  return {
    isFlat: true,
    step() {},
    resize() {},
    syncTheme() {},
    setVisible() {},
    setPaused() {},
    applyQuality() {},
    setScrollPush() {},
    present,
    flyOut,
    dropIn,
    getPresented(sideKey) {
      return state[sideKey]?.presented ?? -1;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      leftContainer?.removeEventListener('click', onClickLeft);
      rightContainer?.removeEventListener('click', onClickRight);
      if (leftContainer) leftContainer.innerHTML = '';
      if (rightContainer) rightContainer.innerHTML = '';
      rootEl?.classList?.remove('hj-has-selection');
    }
  };
}
