import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCardViewModel,
  buildDetailViewModel,
  createFocusRestorer,
  formatMemberSummary,
  formatVnd,
  setBackgroundInert
} from '../src/hero-journey/detail-helpers.js';
import { buildDetailMarkup, createDetail } from '../src/hero-journey/detail.js';
import { initDestinationFrames } from '../src/hero-journey/destination-frames.js';

function createFakeClassList(initial = []) {
  const set = new Set(initial);
  return {
    add(...names) { names.forEach((n) => set.add(n)); },
    remove(...names) { names.forEach((n) => set.delete(n)); },
    contains(n) { return set.has(n); },
    toggle(n, force) {
      if (force === undefined) {
        if (set.has(n)) { set.delete(n); return false; }
        set.add(n); return true;
      }
      if (force) set.add(n); else set.delete(n);
      return Boolean(force);
    }
  };
}

function createFakeDomNode(tag = 'div', classes = []) {
  const listeners = new Map();
  const attrs = new Map();
  let html = '';
  let buttons = [];
  let focusCalls = [];
  let removed = false;

  const node = {
    tagName: tag.toUpperCase(),
    className: classes.join(' '),
    classList: createFakeClassList(classes),
    dataset: {},
    hidden: false,
    inert: false,
    isConnected: true,
    value: '',
    textContent: '',
    scrollTop: 0,
    style: {
      setProperty() {},
      removeProperty() {},
      getPropertyValue() { return ''; }
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.get(k) ?? null; },
    removeAttribute(k) { attrs.delete(k); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    listenerCount(type) { return listeners.get(type)?.size || 0; },
    dispatch(type, evt = {}) {
      [...(listeners.get(type) || [])].forEach((fn) => fn(evt));
    },
    focus(opts) { focusCalls.push(opts); },
    get focusCalls() { return focusCalls; },
    closest(sel) {
      if (sel === '.hj-root' && node.classList.contains('hj-root')) return node;
      return null;
    },
    get innerHTML() { return html; },
    set innerHTML(val) {
      html = String(val);
      buttons = [...html.matchAll(/data-i="(\d+)"/g)].map((m) => {
        const b = createFakeDomNode('button', ['hj-pframe']);
        b.dataset.i = m[1];
        return b;
      });
    },
    querySelectorAll(sel) {
      if (sel === '[data-i]') return buttons;
      return [];
    },
    querySelector(sel) {
      const m = sel.match(/^\[data-i="(\d+)"\]$/);
      return m ? buttons.find((b) => b.dataset.i === m[1]) || null : null;
    },
    getBoundingClientRect() { return { left: 100, top: 100, width: 160, height: 180, right: 260 }; },
    remove() { removed = true; },
    get isRemoved() { return removed; }
  };
  return node;
}

const SAMPLE_DEST = {
  slug: 'hoi-an',
  key: 'Hội An',
  tourQuery: 'Hội An',
  province: 'Đà Nẵng',
  region: 'Di sản phố cổ',
  line: 'Đèn lồng thắp sáng bên sông Hoài',
  accent: '#C8643C',
  leadPlaceId: 12,
  tours: [
    { id: 101, kind: 'TOUR', name: 'Tour Phố Cổ', price: 1000000, memberPrice: 900000, vipTeaserPrice: 900000 }
  ],
  hotels: [
    { id: 202, kind: 'HOTEL', name: 'Anantara Hội An', price: 2000000, memberPrice: 1800000, vipTeaserPrice: 1800000 }
  ],
  landmarks: [
    {
      id: 'chua-cau',
      placeId: 12,
      name: 'Chùa Cầu',
      img: '/images/landmarks/chua_cau_hoi_an.jpg',
      short: 'Cầu gỗ mái ngói hơn 400 năm tuổi',
      desc: 'Biểu tượng kiến trúc phố cổ.',
      history: 'Xây dựng đầu thế kỷ 17.',
      hours: '07:00 - 21:00',
      price: 'Miễn phí',
      address: 'Nguyễn Thị Minh Khai, Hội An',
      attribution: 'TravelAI',
      license: 'CC BY-SA'
    }
  ],
  dishes: [
    {
      id: 'cao-lau',
      name: 'Cao Lầu',
      img: '/images/culture/cao-lau.jpg',
      short: 'Mì sợi vàng thịt xá xíu',
      desc: 'Món ăn đặc trưng của Hội An.',
      taste: 'Đậm vị nước tro Cù Lao Chàm.',
      price: '45.000₫',
      whereToEat: 'Chợ Hội An'
    }
  ]
};

test('detail-helpers formats VND, member pricing summary, card view-model, and detail view-model cleanly', () => {
  assert.equal(formatVnd(900000), '900.000₫');
  assert.equal(formatVnd(NaN), '');

  const summary = formatMemberSummary(SAMPLE_DEST.landmarks[0], SAMPLE_DEST, 'landmark', { discountPercent: 10 });
  assert.match(summary, /Hội viên -10% từ 900\.000₫/);

  const cardVm = buildCardViewModel(SAMPLE_DEST.landmarks[0], 'landmark', SAMPLE_DEST, { isVip: true, discountPercent: 10 });
  assert.equal(cardVm.kicker, 'Hội An · Thắng cảnh di sản');
  assert.equal(cardVm.story, 'Xây dựng đầu thế kỷ 17.');
  assert.equal(cardVm.whereLabel, 'Địa chỉ');
  assert.equal(cardVm.aiLabel, 'Mở VIP Concierge');

  const dishDetailVm = buildDetailViewModel(SAMPLE_DEST.dishes[0], 'dish', SAMPLE_DEST, { isPremium: false });
  assert.equal(dishDetailVm.eyebrow, 'Hội An · Ẩm thực đặc sản');
  assert.equal(dishDetailVm.whereLabel, 'Ăn ở đâu ngon');
  assert.equal(dishDetailVm.addressHidden, true);
  assert.equal(dishDetailVm.aiLabel, 'Lên lịch trình AI');
});

test('setBackgroundInert and createFocusRestorer toggle background inert/aria-hidden and restore focus without scrolling', () => {
  const stage = createFakeDomNode('section', ['hj-stage']);
  const triggerBtn = createFakeDomNode('button');
  const restorer = createFocusRestorer();

  restorer.capture(triggerBtn);
  setBackgroundInert([stage], true);
  assert.equal(stage.inert, true);
  assert.equal(stage.getAttribute('aria-hidden'), 'true');

  setBackgroundInert([stage], false);
  assert.equal(stage.inert, false);
  assert.equal(stage.getAttribute('aria-hidden'), null);

  assert.equal(restorer.restore(), true);
  assert.deepEqual(triggerBtn.focusCalls, [{ preventScroll: true }]);
  assert.equal(restorer.restore(), false, 'restore clears saved reference once');
});

test('createDetail renders postcard, membership pricing, Esc/backdrop/close focus restoration, and destroys cleanly', () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const winListeners = new Map();
  const triggerBtn = createFakeDomNode('button');

  globalThis.window = {
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { winListeners.get(type)?.delete(fn); }
  };
  globalThis.document = { activeElement: triggerBtn };

  const nodes = {
    '.hj-dt-note': createFakeDomNode('textarea'),
    '.hj-dt-postcard-txt': createFakeDomNode('p'),
    '.hj-dt-member-box': createFakeDomNode('div'),
    '.hj-dt-quota': createFakeDomNode('div'),
    '.hj-detail__foot': createFakeDomNode('footer'),
    '.hj-dt-eyebrow': createFakeDomNode('p'),
    '.hj-dt-postcard-mono': createFakeDomNode('span'),
    '.hj-dt-img': createFakeDomNode('img'),
    '.hj-dt-name': createFakeDomNode('h3'),
    '.hj-dt-short': createFakeDomNode('p'),
    '.hj-dt-desc': createFakeDomNode('p'),
    '.hj-dt-story-lbl': createFakeDomNode('p'),
    '.hj-dt-story': createFakeDomNode('p'),
    '.hj-dt-where-lbl': createFakeDomNode('p'),
    '.hj-dt-where': createFakeDomNode('p'),
    '.hj-dt-price': createFakeDomNode('p'),
    '.hj-dt-addr-grp': createFakeDomNode('div'),
    '.hj-dt-addr': createFakeDomNode('p'),
    '.hj-detail__x': createFakeDomNode('button')
  };
  const closeBtn = nodes['.hj-detail__x'];
  const backdrop = createFakeDomNode('div', ['hj-detail__scrim']);
  const stage = createFakeDomNode('section', ['hj-stage']);
  const detailEl = createFakeDomNode('aside', ['hj-detail', 'hj-root']);
  detailEl.querySelector = (sel) => nodes[sel] || null;
  detailEl.querySelectorAll = (sel) => (sel === '[data-hj-close]' ? [backdrop, closeBtn] : []);

  const events = [];
  const detail = createDetail({
    el: detailEl,
    inertTargets: [stage],
    getUserState: () => ({ discountPercent: 10, isPremium: true, badge: 'VIP' }),
    onOpen: () => events.push('open'),
    onClose: () => events.push('close')
  });

  try {
    detail.open(SAMPLE_DEST.landmarks[0], 'landmark', SAMPLE_DEST, triggerBtn);
    assert.equal(detail.isOpen, true);
    assert.equal(detailEl.getAttribute('aria-hidden'), 'false');
    assert.equal(stage.inert, true);
    assert.equal(stage.getAttribute('aria-hidden'), 'true');
    assert.match(nodes['.hj-dt-member-box'].innerHTML, /900\.000₫/);
    assert.match(nodes['.hj-dt-foot'].innerHTML, /Lên lịch trình VIP/);

    // Postcard live editor updates text and removes is-empty
    nodes['.hj-dt-note'].value = 'Hoàng hôn Hội An tuyệt đẹp';
    nodes['.hj-dt-note'].dispatch('input');
    assert.equal(nodes['.hj-dt-postcard-txt'].textContent, 'Hoàng hôn Hội An tuyệt đẹp');
    assert.equal(nodes['.hj-dt-postcard-txt'].classList.contains('is-empty'), false);

    // Esc closes drawer, un-inerts background, and restores focus cleanly
    [...(winListeners.get('keydown') || [])].forEach((fn) => fn({ key: 'Escape' }));
    assert.equal(detail.isOpen, false);
    assert.equal(stage.inert, false);
    assert.equal(detailEl.getAttribute('aria-hidden'), 'true');
    assert.deepEqual(triggerBtn.focusCalls, [{ preventScroll: true }]);

    // Backdrop click also dismisses and restores focus
    detail.open(SAMPLE_DEST.dishes[0], 'dish', SAMPLE_DEST, triggerBtn);
    assert.equal(detail.isOpen, true);
    backdrop.dispatch('click');
    assert.equal(detail.isOpen, false);
    assert.equal(triggerBtn.focusCalls.length, 2);

    detail.destroy();
    assert.equal(winListeners.get('keydown')?.size || 0, 0);
    assert.equal(detailEl.isRemoved, true);
    assert.deepEqual(events, ['open', 'close', 'open', 'close']);
  } finally {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
  }
});

test('initDestinationFrames wires .hj-icard selection, Chi tiet portal drawer, inert/Esc restoration, and aria-pressed sync', () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const winListeners = new Map();
  const bodyChildren = [];
  const frameTrigger = createFakeDomNode('button', ['hj-pframe']);
  const moreTrigger = createFakeDomNode('button');

  globalThis.window = {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    location: { search: '?skipIntro=1&flat=1' },
    matchMedia: () => ({ matches: false }),
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { winListeners.get(type)?.delete(fn); }
  };

  const detailNodes = {
    '.hj-dt-note': createFakeDomNode('textarea'),
    '.hj-dt-postcard-txt': createFakeDomNode('p'),
    '.hj-dt-member-box': createFakeDomNode('div'),
    '.hj-dt-quota': createFakeDomNode('div'),
    '.hj-detail__foot': createFakeDomNode('footer'),
    '.hj-dt-eyebrow': createFakeDomNode('p'),
    '.hj-dt-postcard-mono': createFakeDomNode('span'),
    '.hj-dt-img': createFakeDomNode('img'),
    '.hj-dt-name': createFakeDomNode('h3'),
    '.hj-dt-short': createFakeDomNode('p'),
    '.hj-dt-desc': createFakeDomNode('p'),
    '.hj-dt-story-lbl': createFakeDomNode('p'),
    '.hj-dt-story': createFakeDomNode('p'),
    '.hj-dt-where-lbl': createFakeDomNode('p'),
    '.hj-dt-where': createFakeDomNode('p'),
    '.hj-dt-price': createFakeDomNode('p'),
    '.hj-dt-addr-grp': createFakeDomNode('div'),
    '.hj-dt-addr': createFakeDomNode('p'),
    '.hj-detail__x': createFakeDomNode('button')
  };
  const backdrop = createFakeDomNode('div', ['hj-detail__scrim']);
  const detailEl = createFakeDomNode('aside', ['hj-detail', 'hj-root']);
  detailEl.querySelector = (sel) => detailNodes[sel] || null;
  detailEl.querySelectorAll = (sel) => (sel === '[data-hj-close]' ? [backdrop, detailNodes['.hj-detail__x']] : []);

  const nodes = {
    '.hj-stage': createFakeDomNode('section', ['hj-stage']),
    '.hj-bg__img': createFakeDomNode('img'),
    '.hj-wipe': createFakeDomNode('div'),
    '.hj-bg-wipe': createFakeDomNode('img'),
    '.hj-frames-canvas': createFakeDomNode('canvas'),
    '.hj-rail--left .hj-rail__a11y': createFakeDomNode(),
    '.hj-rail--right .hj-rail__a11y': createFakeDomNode(),
    '.hj-rail--left .hj-rail__flat': createFakeDomNode(),
    '.hj-rail--right .hj-rail__flat': createFakeDomNode(),
    '.hj-userbar': createFakeDomNode(),
    '.hj-kicker': createFakeDomNode(),
    '.hj-title': createFakeDomNode(),
    '.hj-title-base': createFakeDomNode(),
    '.hj-title-lit': createFakeDomNode(),
    '.hj-sub': createFakeDomNode(),
    '.hj-stage-nav': createFakeDomNode(),
    '.hj-autoplay': createFakeDomNode('button'),
    '.hj-mrail--left': createFakeDomNode(),
    '.hj-mrail--right': createFakeDomNode(),
    '.hj-card': createFakeDomNode('article', ['hj-card', 'hj-icard']),
    '.hj-card__close': createFakeDomNode('button'),
    '.hj-card__kicker': createFakeDomNode('span'),
    '.hj-card__title': createFakeDomNode('h2'),
    '.hj-card__short': createFakeDomNode('p'),
    '.hj-icard__story': createFakeDomNode('p'),
    '.hj-card__meta': createFakeDomNode('p'),
    '.hj-card__actions': createFakeDomNode('div'),
    '.hj-ic-quota': createFakeDomNode('div'),
    '.hj-detail': detailEl
  };

  globalThis.document = {
    activeElement: frameTrigger,
    body: {
      appendChild(node) { bodyChildren.push(node); }
    },
    querySelectorAll: () => [],
    createElement: (tag) => createFakeDomNode(tag)
  };

  const root = createFakeDomNode('div');
  root.querySelector = (sel) => nodes[sel] || null;
  let ctrl = null;

  try {
    ctrl = initDestinationFrames({
      root,
      mode: 'hero',
      destinations: [SAMPLE_DEST],
      userState: { isPremium: true, discountPercent: 5, aiQuotaAllowed: false }
    });

    assert.equal(bodyChildren.includes(detailEl), true, 'detail drawer portals to document.body');

    ctrl.selectLandmark(0);
    assert.equal(nodes['.hj-card'].hidden, false);
    assert.equal(nodes['.hj-card'].classList.contains('is-left'), true);
    assert.equal(nodes['.hj-icard__story'].textContent, 'Xây dựng đầu thế kỷ 17.');
    assert.match(nodes['.hj-card__actions'].innerHTML, /data-action="more">Chi tiết</);
    assert.equal(nodes['.hj-rail--left .hj-rail__flat'].querySelector('[data-i="0"]').getAttribute('aria-pressed'), 'true');
    assert.equal(nodes['.hj-mrail--left'].querySelector('[data-i="0"]').getAttribute('aria-pressed'), 'true');

    // Clicking "Chi tiet" opens the portal detail drawer and marks stage inert
    moreTrigger.dataset.action = 'more';
    nodes['.hj-card__actions'].dispatch('click', {
      target: { closest: () => moreTrigger }
    });
    assert.equal(ctrl.getState().detailOpen, true);
    assert.equal(nodes['.hj-stage'].inert, true);

    // First Escape closes detail drawer and keeps card open while restoring focus to "Chi tiet"
    [...(winListeners.get('keydown') || [])].forEach((fn) => fn({ key: 'Escape' }));
    assert.equal(ctrl.getState().detailOpen, false);
    assert.equal(nodes['.hj-stage'].inert, false);
    assert.equal(nodes['.hj-card'].hidden, false);
    assert.deepEqual(moreTrigger.focusCalls, [{ preventScroll: true }]);

    // Second Escape closes .hj-icard, resets aria-pressed, and restores frame trigger focus
    [...(winListeners.get('keydown') || [])].forEach((fn) => fn({ key: 'Escape' }));
    assert.equal(nodes['.hj-card'].hidden, true);
    assert.equal(nodes['.hj-rail--left .hj-rail__flat'].querySelector('[data-i="0"]').getAttribute('aria-pressed'), 'false');
    assert.equal(nodes['.hj-mrail--left'].querySelector('[data-i="0"]').getAttribute('aria-pressed'), 'false');
    assert.deepEqual(frameTrigger.focusCalls, [{ preventScroll: true }]);
  } finally {
    ctrl?.destroy();
    assert.equal(detailEl.isRemoved, true);
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
  }
});

test('detail markup includes dialog role and style.css defines drawer/icard rules without blue hexes', () => {
  const markup = buildDetailMarkup();
  assert.match(markup, /role="dialog" aria-modal="true"/);
  assert.match(markup, /class="hj-dt-member-box"[^>]*hidden/);
  assert.match(markup, /class="hj-dt-note"/);

  const css = fs.readFileSync(path.resolve(import.meta.dirname, '../src/hero-journey/style.css'), 'utf8');
  assert.match(css, /\.hj-detail\.is-on/);
  assert.match(css, /\.hj-icard/);
  assert.doesNotMatch(css, /#1180C0|#0EA5E9|#2563EB/i);
});
