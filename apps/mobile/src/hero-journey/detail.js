/* =====================================================================
   NGĂN KÉO CHI TIẾT & KẾT NỐI ĐỊNH TUYẾN THẬT  (tiền tố .hj- + destroy)

   Các nút hành động nối thẳng tới router của travelai-system:
   - "Xem trên bản đồ"      -> Google Maps theo tọa độ (lat,lng) hoặc tìm chính xác địa danh
   - "Lên lịch trình AI"    -> /ai-chat?dest=... (hoặc Mở VIP Concierge)
   - "Hỏi AI về di sản này" -> /ai-chat?dest=...&prompt=...
   - "Xem tour"             -> /booking/tours?dest=...
   - "Xem khách sạn"        -> /booking/hotels?dest=...
   ===================================================================== */
import { wait } from './utils.js';
import { applyImageSource } from './images.js';

function formatVnd(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '';
  return `${Math.round(amount).toLocaleString('vi-VN')}₫`;
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createDetail({
  el,
  inertTargets = [],
  getUserState = () => ({}),
  onOpen = () => {},
  onClose = () => {},
  onAction = () => {}
}) {
  const $ = s => el.querySelector(s);
  const msg = $('.hj-dt-note'), cardText = $('.hj-dt-postcard-txt');
  const memberBox = $('.hj-dt-member-box');
  const quotaBox = $('.hj-dt-quota');
  const foot = $('.hj-detail__foot');
  let cur = null, typing = 0;

  function syncPostcard() {
    cardText.textContent = msg.value || 'Ghi vài dòng cảm nhận tại phố cổ…';
    cardText.classList.toggle('is-empty', !msg.value);
  }
  msg.addEventListener('input', syncPostcard);

  function renderMemberPricing(dest) {
    if (!memberBox) return;
    const state = getUserState() || {};
    const topTour = dest.tours?.[0];
    const topHotel = dest.hotels?.[0];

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
            ${hasDiscount
              ? `<span class="hj-detail__strike">${formatVnd(topTour.price)}</span><span class="hj-detail__promo">${formatVnd(topTour.memberPrice)} (-${state.discountPercent}%)</span>`
              : `<strong>${formatVnd(topTour.price)}</strong> · <span class="hj-detail__promo">VIP ${formatVnd(topTour.vipTeaserPrice)}</span>`}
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
            ${hasDiscount
              ? `<span class="hj-detail__strike">${formatVnd(topHotel.price)}</span><span class="hj-detail__promo">${formatVnd(topHotel.memberPrice)} (-${state.discountPercent}%)</span>`
              : `<strong>${formatVnd(topHotel.price)}</strong> · <span class="hj-detail__promo">VIP ${formatVnd(topHotel.vipTeaserPrice)}</span>`}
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

    memberBox.innerHTML = `
      <p class="hj-label">Ưu đãi hội viên &amp; đặt dịch vụ tại ${escapeHtml(dest.key)}</p>
      ${rows.join('')}
      ${tierBanner}
    `;
  }

  function renderFooterActions(item, kind) {
    if (!foot) return;
    const state = getUserState() || {};
    const isDish = kind === 'dish';
    const aiLabel = state.isVip
      ? 'Mở VIP Concierge'
      : state.isPremium
        ? 'Lên lịch trình VIP'
        : 'Lên lịch trình AI';

    if (item.isSponsored) {
      foot.innerHTML = `
        <button class="hj-btn hj-btn--line" type="button" data-hj-dt="map">Xem trên bản đồ</button>
        <button class="hj-btn hj-btn--accent" type="button" data-hj-dt="sponsored">Xem ưu đãi tài trợ</button>
      `;
      return;
    }

    if (isDish) {
      foot.innerHTML = `
        <button class="hj-btn hj-btn--line" type="button" data-hj-dt="tours">Xem tour</button>
        <button class="hj-btn hj-btn--dark" type="button" data-hj-dt="itinerary">${aiLabel}</button>
      `;
      return;
    }

    foot.innerHTML = `
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="map">Xem trên bản đồ</button>
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="tours">Xem tour</button>
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="hotels">Xem khách sạn</button>
      <button class="hj-btn hj-btn--line" type="button" data-hj-dt="ai-heritage">Hỏi AI về di sản này</button>
      <button class="hj-btn hj-btn--dark" type="button" data-hj-dt="itinerary">${aiLabel}</button>
    `;
  }

  let returnFocus = null;
  function setBackgroundInert(on) {
    inertTargets.forEach(t => {
      t.inert = on;
      if (on) t.setAttribute('aria-hidden', 'true');
      else t.removeAttribute('aria-hidden');
    });
  }

  function open(item, kind = 'landmark', dest, triggerEl = null) {
    if (!item || !dest) return;
    cur = { item, kind, dest };
    returnFocus = triggerEl || (typeof document !== 'undefined' ? document.activeElement : null);
    const isDish = kind === 'dish';

    $('.hj-dt-eyebrow').textContent = item.isSponsored
      ? `${dest.key} · ${item.sponsoredBadge || 'Tài trợ'}`
      : `${dest.key} · ${isDish ? 'Ẩm thực đặc sản' : 'Thắng cảnh di sản'}`;
    $('.hj-dt-postcard-mono').textContent = `Bưu thiếp · ${dest.key}`;
    applyImageSource($('.hj-dt-img'), item.img, { eager: true, label: item.name });
    $('.hj-dt-img').alt = item.name;
    $('.hj-dt-name').textContent = item.name;
    $('.hj-dt-short').textContent = item.short;
    $('.hj-dt-desc').textContent = item.attribution
      ? `${item.desc} (Ảnh: ${item.attribution}${item.license ? ` · ${item.license}` : ''})`
      : item.desc;

    $('.hj-dt-story-lbl').textContent = isDish ? 'Hương vị đặc trưng' : 'Câu chuyện & lịch sử';
    $('.hj-dt-story').textContent = isDish ? item.taste : item.history;

    $('.hj-dt-where-lbl').textContent = isDish ? 'Ăn ở đâu ngon' : 'Giờ mở cửa';
    $('.hj-dt-where').textContent = isDish ? item.whereToEat : item.hours;

    $('.hj-dt-price').textContent = item.price || 'Tham quan tự do';
    const addrBox = $('.hj-dt-addr-grp');
    addrBox.hidden = isDish;
    if (!isDish) $('.hj-dt-addr').textContent = item.address || '';

    renderMemberPricing(dest);
    renderFooterActions(item, kind);

    if (quotaBox) {
      quotaBox.hidden = true;
      quotaBox.innerHTML = '';
    }

    msg.value = '';
    syncPostcard();

    el.classList.add('is-on');
    el.setAttribute('aria-hidden', 'false');
    setBackgroundInert(true);
    onOpen();

    if (!el.closest('.hj-root')?.classList.contains('hj-is-auto')) {
      setTimeout(() => $('.hj-detail__x')?.focus({ preventScroll: true }), 60);
    }
  }

  function close() {
    if (!el.classList.contains('is-on')) return;
    typing++;
    el.classList.remove('is-on');
    el.setAttribute('aria-hidden', 'true');
    setBackgroundInert(false);
    const back = returnFocus;
    returnFocus = null;
    back?.focus?.({ preventScroll: true });
    onClose();
  }

  async function type(text, alive = () => true) {
    const id = ++typing;
    msg.value = '';
    for (const ch of Array.from(text)) {
      if (id !== typing || !alive()) return;
      msg.value += ch;
      syncPostcard();
      await wait(ch === ' ' ? 60 : 35);
    }
  }

  const closeBtns = [...el.querySelectorAll('[data-hj-close]')];
  closeBtns.forEach(b => b.addEventListener('click', close));

  const onKeyDown = e => { if (e.key === 'Escape') close(); };
  window.addEventListener('keydown', onKeyDown);

  const onPanelClick = e => {
    const btn = e.target.closest('[data-hj-dt]');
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

    close();
    onAction({
      type: typeKey,
      dest: dest.slug,
      destName: dest.key,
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
  el.addEventListener('click', onPanelClick);

  return {
    open,
    close,
    type,
    refreshUserState: () => {
      if (cur && el.classList.contains('is-on')) {
        renderMemberPricing(cur.dest);
        renderFooterActions(cur.item, cur.kind);
      }
    },
    get isOpen() { return el.classList.contains('is-on'); },
    destroy() {
      close();
      msg.removeEventListener('input', syncPostcard);
      closeBtns.forEach(b => b.removeEventListener('click', close));
      window.removeEventListener('keydown', onKeyDown);
      el.removeEventListener('click', onPanelClick);
    }
  };
}
