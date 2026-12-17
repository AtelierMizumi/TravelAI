import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createDetail } from '../src/hero-journey/detail.js';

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
    assert.match(nodes['.hj-detail__foot'].innerHTML, /Lên lịch trình VIP/);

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
    // The portal element is removed by its owner (destination-frames destroy), not by createDetail.
    assert.deepEqual(events, ['open', 'close', 'open', 'close']);
  } finally {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
  }
});

test('detail dialog markup in destination-frames.js and style.css defines drawer/icard rules without blue hexes', () => {
  const js = fs.readFileSync(path.resolve(import.meta.dirname, '../src/hero-journey/destination-frames.js'), 'utf8');
  assert.match(js, /role="dialog" aria-modal="true"/);
  assert.match(js, /hj-dt-member-box"[^>]*hidden/);
  assert.match(js, /class="hj-dt-note"/);

  const css = fs.readFileSync(path.resolve(import.meta.dirname, '../src/hero-journey/style.css'), 'utf8');
  assert.match(css, /\.hj-detail\.is-on/);
  assert.match(css, /\.hj-icard/);
  assert.doesNotMatch(css, /#1180C0|#0EA5E9|#2563EB/i);
});
