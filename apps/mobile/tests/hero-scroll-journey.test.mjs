import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createThread } from '../src/hero-journey/thread.js';
import { createTour } from '../src/hero-journey/tour.js';
import { gsap } from '../src/hero-journey/gsap-runtime.js';

// GSAP's ticker keeps the node event loop alive once the journey module has loaded.
test.after(() => gsap.ticker.sleep());

function createClassList(initial = []) {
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

function createFakeNode(tag = 'div', classes = []) {
  const listeners = new Map();
  const attrs = new Map();
  const styleProps = new Map();
  let html = '';
  let buttons = [];
  let removed = false;
  return {
    tagName: tag.toUpperCase(),
    className: classes.join(' '),
    classList: createClassList(classes),
    dataset: {},
    hidden: false,
    textContent: '',
    offsetWidth: 44,
    offsetHeight: 220,
    style: {
      strokeDasharray: 0,
      strokeDashoffset: 0,
      transform: '',
      webkitMaskImage: '',
      maskImage: '',
      setProperty(k, v) { styleProps.set(k, v); },
      getPropertyValue(k) { return styleProps.get(k) || ''; },
      removeProperty(k) { styleProps.delete(k); }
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
    get innerHTML() { return html; },
    set innerHTML(val) {
      html = String(val);
      buttons = [...html.matchAll(/data-i="(\d+)"/g)].map((m) => {
        const b = createFakeNode('button');
        b.dataset.i = m[1];
        return b;
      });
    },
    querySelectorAll(sel) {
      if (sel === '.hj-jrail__dot' || sel === '[data-i]') return buttons;
      if (sel === '.hj-jrail__pip') return buttons.map(() => createFakeNode('span', ['hj-jrail__pip']));
      return [];
    },
    querySelector(sel) {
      const m = sel.match(/^\[data-i="(\d+)"\]$/);
      return m ? buttons.find((b) => b.dataset.i === m[1]) || null : null;
    },
    getBoundingClientRect() { return { left: 10, top: 20, width: 44, height: 220, right: 54 }; },
    getTotalLength() { return 200; },
    getPointAtLength(d) { return { x: 20, y: d }; },
    remove() { removed = true; },
    get isRemoved() { return removed; }
  };
}

function createFakeWindow(search = '') {
  const listeners = new Map();
  return {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    scrollY: 0,
    scrollCalls: [],
    location: { search },
    matchMedia: () => ({ matches: false }),
    scrollTo(opts) {
      this.scrollCalls.push(opts);
      this.scrollY = typeof opts === 'object' ? opts.top : opts;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    listenerCount(type) { return listeners.get(type)?.size || 0; },
    dispatch(type, evt = {}) {
      [...(listeners.get(type) || [])].forEach((fn) => fn(evt));
    }
  };
}

const THREE_DESTS = [
  { slug: 'hoi-an', key: 'Hội An', province: 'Quảng Nam', accent: '#C8643C', region: 'Di sản', line: 'Phố cổ', landmarks: [{ id: 'a', name: 'Chùa Cầu', img: '' }], dishes: [{ id: 'b', name: 'Cao Lầu', img: '' }] },
  { slug: 'hue', key: 'Huế', province: 'Huế', accent: '#7C4DFF', region: 'Cố đô', line: 'Sông Hương', landmarks: [{ id: 'c', name: 'Đại Nội', img: '' }], dishes: [{ id: 'd', name: 'Bún Bò', img: '' }] },
  { slug: 'ha-giang', key: 'Hà Giang', province: 'Hà Giang', accent: '#2E7D6B', region: 'Cao nguyên', line: 'Mã Pí Lèng', landmarks: [{ id: 'e', name: 'Đèo Mã Pí Lèng', img: '' }], dishes: [{ id: 'f', name: 'Thắng Cố', img: '' }] }
];

// Ngọc's journey reads many .hj-* nodes from its root; hand out fake nodes on demand.
function lazyRoot() {
  const nodes = new Map();
  return {
    classList: createFakeNode('div').classList,
    querySelector(sel) {
      if (!nodes.has(sel)) nodes.set(sel, createFakeNode('div'));
      return nodes.get(sel);
    },
    querySelectorAll() { return []; }
  };
}

test('createThread renders destination dots, updates dashoffset + boat, and removes listeners on destroy()', () => {
  const prevWin = globalThis.window;
  const mockWin = createFakeWindow();
  globalThis.window = mockWin;

  try {
    const wrap = createFakeNode('nav', ['hj-jrail']);
    const dots = createFakeNode('ol', ['hj-jrail__dots']);
    const svg = createFakeNode('svg', ['hj-jrail__svg']);
    const pathEl = createFakeNode('path', ['hj-thread-path']);
    const glowEl = createFakeNode('path', ['hj-thread-glow']);
    const boatEl = createFakeNode('div', ['hj-jrail__boat']);
    const map = {
      '.hj-jrail': wrap,
      '.hj-jrail__dots': dots,
      '.hj-jrail__svg': svg,
      '.hj-thread-path': pathEl,
      '.hj-thread-glow': glowEl,
      '.hj-jrail__boat': boatEl
    };
    const root = { querySelector: (sel) => map[sel] || null };
    const picked = [];

    const thread = createThread({
      root,
      destinations: THREE_DESTS,
      onSelect: (idx) => picked.push(idx)
    });

    thread.build();
    assert.equal(pathEl.getAttribute('d').startsWith('M '), true);

    thread.set(0.5);
    assert.equal(pathEl.style.strokeDashoffset, 100);
    assert.equal(boatEl.style.transform, 'translate(20px, 100px)');

    thread.setActive(2);
    assert.equal(dots.querySelector('[data-i="2"]').classList.contains('is-on'), true);

    dots.dispatch('click', {
      target: { closest: () => dots.querySelector('[data-i="1"]') },
      stopPropagation() {}
    });
    assert.deepEqual(picked, [1]);

    thread.destroy();
    assert.equal(dots.listenerCount('click'), 0);
    assert.equal(mockWin.listenerCount('resize'), 0);
  } finally {
    globalThis.window = prevWin;
  }
});

test('createTour flags the root while running and stop() cancels cleanly', () => {
  const prevWin = globalThis.window;
  const mockWin = createFakeWindow();
  globalThis.window = mockWin;
  try {
    const root = createFakeNode('div');
    const lenisCalls = [];
    const lenis = {
      scroll: 0,
      scrollTo(y, opts = {}) { lenisCalls.push([y, Boolean(opts.immediate)]); opts.onComplete?.(); }
    };
    const detail = { isOpen: false, open() {}, type: async () => {}, close() {} };
    const tour = createTour({
      root,
      lenis,
      journey: { posOf: i => i * 100, st: { end: 1000 } },
      destinations: THREE_DESTS.slice(0, 2),
      selectLandmark() {},
      selectDish() {},
      dismissSelection() {},
      detail,
      heroGlow: { sweep: () => Promise.resolve() },
      onFinish() {}
    });

    tour.start();
    assert.equal(tour.running, true);
    assert.equal(root.classList.contains('hj-is-auto'), true);

    tour.stop();
    assert.equal(tour.running, false);
    assert.equal(root.classList.contains('hj-is-auto'), false);
    assert.deepEqual(lenisCalls.at(-1), [0, true]);
    tour.destroy();
  } finally {
    globalThis.window = prevWin;
  }
});

test('journey source files are scoped and contain zero local paths', () => {
  for (const file of ['thread.js', 'journey.js', 'tour.js', 'destination-frames.js']) {
    const content = fs.readFileSync(path.resolve(import.meta.dirname, `../src/hero-journey/${file}`), 'utf8');
    assert.doesNotMatch(content, /\/home\//);
  }
});
