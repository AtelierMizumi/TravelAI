/* =====================================================================
   SLIDE-OVER DETAIL DRAWER, POSTCARD EDITOR & MEMBERSHIP PRICING
   Reused from hero-journey detail.js with background inert/focus restoration,
   preventScroll focus management, portal cleanup, and shared Esc support.
   ===================================================================== */
import { escapeHtml, wait } from './utils.js';
import { applyImageSource } from './images.js';
import {
  buildDetailViewModel,
  createFocusRestorer,
  formatVnd,
  setBackgroundInert
} from './detail-helpers.js';

export function buildDetailMarkup() {
  return `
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

export function createDetail({
  el,
  inertTargets = [],
  listenKeyboard = true,
  getUserState = () => ({}),
  onOpen = () => {},
  onClose = () => {},
  onAction = () => {}
} = {}) {
  if (!el) {
    return {
      open() {},
      close() {},
      type: async () => {},
      refreshUserState() {},
      get isOpen() { return false; },
      destroy() {}
    };
  }

  const q = (s) => el.querySelector?.(s) || null;
  const setText = (sel, text) => {
    const node = q(sel);
    if (node) node.textContent = text;
  };

  const msg = q('.hj-dt-note');
  const cardText = q('.hj-dt-postcard-txt');
  const memberBox = q('.hj-dt-member-box');
  const quotaBox = q('.hj-dt-quota');
  const foot = q('.hj-detail__foot');
  const focusRestorer = createFocusRestorer();

  let cur = null;
  let typing = 0;
  let destroyed = false;
  let focusTimer = 0;

  function syncPostcard() {
    if (!msg || !cardText) return;
    cardText.textContent = msg.value || 'Ghi vài dòng cảm nhận tại phố cổ…';
    cardText.classList?.toggle('is-empty', !msg.value);
  }
  msg?.addEventListener('input', syncPostcard);

  function renderMemberPricing(dest) {
    if (!memberBox) return;
    const state = getUserState() || {};
    const topTour = dest?.tours?.[0];
    const topHotel = dest?.hotels?.[0];

    if (!topTour && !topHotel) {
      memberBox.hidden = true;
      memberBox.innerHTML = '';
      return;
    }

    memberBox.hidden = false;
    const rows = [];
    if (topTour) {
      const hasDiscount = state.discountPercent > 0 && topTour.memberPrice < topTour.price;
      rows.push(`
        <div class="hj-detail__member-price">
          <span>Tour gợi ý · <strong>${escapeHtml(topTour.name)}</strong></span>
          <span>
            ${
              hasDiscount
                ? `<span class="hj-detail__strike">${formatVnd(topTour.price)}</span><span class="hj-detail__promo">${formatVnd(topTour.memberPrice)} (-${state.discountPercent}%)</span>`
                : `<strong>${formatVnd(topTour.price)}</strong> · <span class="hj-detail__promo">VIP ${formatVnd(topTour.vipTeaserPrice)}</span>`
            }
          </span>
        </div>
      `);
    }
    if (topHotel) {
      const hasDiscount = state.discountPercent > 0 && topHotel.memberPrice < topHotel.price;
      rows.push(`
        <div class="hj-detail__member-price">
          <span>Khách sạn · <strong>${escapeHtml(topHotel.name)}</strong></span>
          <span>
            ${
              hasDiscount
                ? `<span class="hj-detail__strike">${formatVnd(topHotel.price)}</span><span class="hj-detail__promo">${formatVnd(topHotel.memberPrice)} (-${state.discountPercent}%)</span>`
                : `<strong>${formatVnd(topHotel.price)}</strong> · <span class="hj-detail__promo">VIP ${formatVnd(topHotel.vipTeaserPrice)}</span>`
            }
          </span>
        </div>
      `);
    }

    const tierBanner = state.isPremium
      ? `<p class="hj-detail__txt"><strong>${escapeHtml(state.badge || state.tier)}</strong> đang áp dụng ưu đãi trực tiếp <strong>-${state.discountPercent}%</strong>.</p>`
      : `<div class="hj-detail__member-price">
           <span class="hj-detail__txt">Nâng cấp Plus (-5%) hoặc Explorer VIP (-10% + Concierge)</span>
           <button type="button" class="hj-btn hj-btn--accent" data-hj-dt="subscriptions">Nâng cấp gói</button>
         </div>`;

    const destName = dest?.key || dest?.name || dest?.province || '';
    memberBox.innerHTML = `
      <p class="hj-label">Ưu đãi hội viên &amp; đặt dịch vụ tại ${escapeHtml(destName)}</p>
      ${rows.join('')}
      ${tierBanner}
    `;
  }

  function renderFooterActions(item, kind, vm) {
    if (!foot) return;
    if (item.isSponsored) {
      foot.innerHTML = `
        <button class="hj-btn hj-btn--line" type="button" data-hj-dt="map">Xem trên bản đồ</button>
        <button class="hj-btn hj-btn--accent" type="button" data-hj-dt="sponsored">Xem ưu đãi tài trợ</button>
      `;
      return;
    }

    if (kind === 'dish') {
      foot.innerHTML = `
        <button class="hj-btn hj-btn--line" type="button" data-hj-dt="tours">Xem tour</button>
        <button class="hj-btn hj-btn--dark" type="button" data-hj-dt="itinerary">${escapeHtml(vm.aiLabel)}</button>
      `;
      return;
    }

    foot.innerHTML = `
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="map">Xem trên bản đồ</button>
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="tours">Xem tour</button>
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="hotels">Xem khách sạn</button>
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="ai-heritage">Hỏi AI về di sản này</button>
      <button class="hj-btn hj-btn--dark" type="button" data-hj-dt="itinerary">${escapeHtml(vm.aiLabel)}</button>
    `;
  }

  function open(item, kind = 'landmark', dest, triggerEl = null) {
    if (destroyed || !item || !dest) return;
    cur = { item, kind, dest };
    const state = getUserState() || {};
    const vm = buildDetailViewModel(item, kind, dest, state);

    setText('.hj-dt-eyebrow', vm.eyebrow);
    setText('.hj-dt-postcard-mono', vm.postcardMono);
    const imgEl = q('.hj-dt-img');
    if (imgEl) {
      applyImageSource(imgEl, item.img, { eager: true, label: item.name });
      imgEl.alt = item.name || '';
    }
    setText('.hj-dt-name', item.name || '');
    setText('.hj-dt-short', item.short || '');
    setText('.hj-dt-desc', vm.desc);
    setText('.hj-dt-story-lbl', vm.storyLabel);
    setText('.hj-dt-story', vm.story);
    setText('.hj-dt-where-lbl', vm.whereLabel);
    setText('.hj-dt-where', vm.whereValue);
    setText('.hj-dt-price', vm.price);

    const addrBox = q('.hj-dt-addr-grp');
    if (addrBox) addrBox.hidden = vm.addressHidden;
    if (!vm.addressHidden) setText('.hj-dt-addr', vm.address);

    renderMemberPricing(dest);
    renderFooterActions(item, kind, vm);

    if (quotaBox) {
      quotaBox.hidden = true;
      quotaBox.innerHTML = '';
    }

    if (msg) {
      msg.value = '';
      syncPostcard();
    }

    if (!el.classList?.contains('is-on')) {
      focusRestorer.capture(triggerEl || (typeof document !== 'undefined' ? document.activeElement : null));
    }

    setBackgroundInert(inertTargets, true);
    el.classList?.add('is-on');
    el.setAttribute?.('aria-hidden', 'false');
    onOpen();

    if (!el.closest?.('.hj-root')?.classList?.contains('hj-is-auto')) {
      clearTimeout(focusTimer);
      focusTimer = setTimeout(() => {
        if (!destroyed && el.classList?.contains('is-on')) {
          q('.hj-detail__x')?.focus?.({ preventScroll: true });
        }
      }, 60);
    }
  }

  function close({ restoreFocus = true } = {}) {
    clearTimeout(focusTimer);
    if (!el.classList?.contains('is-on')) return false;
    typing++;
    el.classList?.remove('is-on');
    el.setAttribute?.('aria-hidden', 'true');
    setBackgroundInert(inertTargets, false);
    if (restoreFocus) focusRestorer.restore();
    onClose();
    return true;
  }

  async function type(text, alive = () => true) {
    if (!msg) return;
    const id = ++typing;
    msg.value = '';
    for (const ch of Array.from(text)) {
      if (id !== typing || !alive() || destroyed) return;
      msg.value += ch;
      syncPostcard();
      await wait(ch === ' ' ? 60 : 35);
    }
  }

  const closeBtns = [...(el.querySelectorAll?.('[data-hj-close]') || [])];
  const onCloseClick = () => close({ restoreFocus: true });
  closeBtns.forEach((b) => b.addEventListener('click', onCloseClick));

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && el.classList?.contains('is-on')) {
      close({ restoreFocus: true });
    }
  };
  if (listenKeyboard && typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
  }

  const onPanelClick = (e) => {
    const btn = e.target?.closest?.('[data-hj-dt]');
    if (!btn || !cur) return;
    const typeKey = btn.dataset.hjDt;
    const { dest, item } = cur;
    const state = getUserState() || {};

    if ((typeKey === 'itinerary' || typeKey === 'ai-heritage') && state.aiQuotaAllowed === false) {
      if (quotaBox) {
        quotaBox.hidden = false;
        quotaBox.innerHTML = `
          <span>${escapeHtml(state.aiQuotaMessage || 'Bạn đã dùng hết 10 lượt AI miễn phí hôm nay.')}</span>
          <button type="button" class="hj-btn hj-btn--accent" data-hj-dt="subscriptions">Nâng cấp ngay</button>
        `;
      }
      return;
    }

    close({ restoreFocus: false });
    onAction({
      type: typeKey,
      dest: dest.slug,
      destName: dest.key || dest.name || dest.province,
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
  el.addEventListener?.('click', onPanelClick);

  return {
    open,
    close,
    type,
    refreshUserState: () => {
      if (cur && el.classList?.contains('is-on')) {
        renderMemberPricing(cur.dest);
        renderFooterActions(cur.item, cur.kind, buildDetailViewModel(cur.item, cur.kind, cur.dest, getUserState() || {}));
      }
    },
    get isOpen() {
      return Boolean(el.classList?.contains('is-on'));
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      close({ restoreFocus: false });
      msg?.removeEventListener('input', syncPostcard);
      closeBtns.forEach((b) => b.removeEventListener('click', onCloseClick));
      if (listenKeyboard && typeof window !== 'undefined') {
        window.removeEventListener('keydown', onKeyDown);
      }
      el.removeEventListener?.('click', onPanelClick);
      el.remove?.();
    }
  };
}
