/* =====================================================================
   PURE FORMATTERS & A11Y INERT/FOCUS HELPERS FOR DESCRIPTION CARD & DETAIL DRAWER
   Reused by destination-frames.js and detail.js so UI formatting and
   focus/inert contracts are directly unit-testable without a browser.
   ===================================================================== */

export function formatVnd(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '';
  return `${Math.round(amount).toLocaleString('vi-VN')}₫`;
}

export function formatMemberSummary(item, dest, kind, userState = {}) {
  if (!item || item.isPlaceholder) return 'Đang cập nhật';
  const isDish = kind === 'dish';
  if (isDish || !dest) return item.price || '—';
  const topTour = dest.tours?.[0];
  const discountPct = Number(userState?.discountPercent || 0);
  if (!topTour || discountPct <= 0) return item.price || '—';
  const discounted = formatVnd(topTour.memberPrice);
  return `${item.price || ''} · Hội viên -${discountPct}% từ ${discounted}`.replace(/^ · /, '');
}

export function buildCardViewModel(item, kind = 'landmark', dest = {}, userState = {}) {
  const isDish = kind === 'dish';
  const destLabel = dest?.key || dest?.name || dest?.province || '';
  const kicker = item?.isSponsored
    ? `${destLabel} · ${item.sponsoredBadge || 'Tài trợ'}`
    : `${destLabel} · ${isDish ? 'Ẩm thực đặc sản' : 'Thắng cảnh di sản'}`;

  return {
    isDish,
    kicker,
    name: item?.name || '',
    short: item?.short || item?.desc || '',
    story: isDish ? (item?.taste || item?.desc || '') : (item?.history || item?.desc || ''),
    showHours: !isDish,
    hours: isDish ? '' : (item?.hours || ''),
    price: formatMemberSummary(item, dest, kind, userState),
    whereLabel: isDish ? 'Ăn ở đâu' : 'Địa chỉ',
    whereValue: isDish ? (item?.whereToEat || '') : (item?.address || ''),
    aiLabel: userState?.isVip
      ? 'Mở VIP Concierge'
      : userState?.isPremium
        ? 'Lên lịch trình VIP'
        : 'Lên lịch trình AI'
  };
}

export function buildDetailViewModel(item, kind = 'landmark', dest = {}, userState = {}) {
  const isDish = kind === 'dish';
  const destLabel = dest?.key || dest?.name || dest?.province || '';
  const eyebrow = item?.isSponsored
    ? `${destLabel} · ${item.sponsoredBadge || 'Tài trợ'}`
    : `${destLabel} · ${isDish ? 'Ẩm thực đặc sản' : 'Thắng cảnh di sản'}`;

  const desc = item?.attribution
    ? `${item.desc || ''} (Ảnh: ${item.attribution}${item.license ? ` · ${item.license}` : ''})`
    : (item?.desc || '');

  return {
    isDish,
    eyebrow,
    postcardMono: `Bưu thiếp · ${destLabel}`,
    desc,
    storyLabel: isDish ? 'Hương vị đặc trưng' : 'Câu chuyện & lịch sử',
    story: isDish ? (item?.taste || '') : (item?.history || ''),
    whereLabel: isDish ? 'Ăn ở đâu ngon' : 'Giờ mở cửa',
    whereValue: isDish ? (item?.whereToEat || '') : (item?.hours || ''),
    price: item?.price || 'Tham quan tự do',
    addressHidden: isDish,
    address: isDish ? '' : (item?.address || ''),
    aiLabel: userState?.isVip
      ? 'Mở VIP Concierge'
      : userState?.isPremium
        ? 'Lên lịch trình VIP'
        : 'Lên lịch trình AI'
  };
}

export function setBackgroundInert(targets, isInert) {
  const list = (Array.isArray(targets) ? targets : [targets]).filter(Boolean);
  for (const node of list) {
    if ('inert' in node || isInert || node.inert !== undefined) {
      node.inert = Boolean(isInert);
    }
    if (isInert) {
      if (node.dataset && !('prevAriaHidden' in node.dataset)) {
        const prev = node.getAttribute?.('aria-hidden');
        node.dataset.prevAriaHidden = prev === null || prev === undefined ? '' : prev;
      }
      node.setAttribute?.('aria-hidden', 'true');
    } else if (node.dataset && 'prevAriaHidden' in node.dataset) {
      const prev = node.dataset.prevAriaHidden;
      delete node.dataset.prevAriaHidden;
      if (prev === '') node.removeAttribute?.('aria-hidden');
      else node.setAttribute?.('aria-hidden', prev);
    } else {
      node.removeAttribute?.('aria-hidden');
    }
  }
}

export function createFocusRestorer() {
  let saved = null;
  return {
    capture(activeEl = typeof document !== 'undefined' ? document.activeElement : null) {
      saved = activeEl && typeof activeEl.focus === 'function' ? activeEl : null;
      return saved;
    },
    restore() {
      const target = saved;
      saved = null;
      if (!target || target.isConnected === false) return false;
      target.focus?.({ preventScroll: true });
      return true;
    },
    get current() {
      return saved;
    }
  };
}
