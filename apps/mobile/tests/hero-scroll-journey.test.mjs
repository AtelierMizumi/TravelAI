import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  heldProgress,
  journeyScrollLength,
  keyToStageDelta,
  plateau,
  stageIndexFromProgress,
  stagePosition
} from '../src/hero-journey/journey-math.js';
import { createThread } from '../src/hero-journey/thread.js';
import { createJourney } from '../src/hero-journey/journey.js';
import { TOUR_STOP_EVENTS, createTour } from '../src/hero-journey/tour.js';
import { initDestinationFrames } from '../src/hero-journey/destination-frames.js';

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

test('journey math: plateau holds near stops, stageIndexFromProgress, stagePosition, and keys', () => {
  // Dwell zone around index 0 (< 0.22 fractional part holds at 0)
  assert.equal(plateau(0.1), 0);
  assert.equal(plateau(1.15), 1);
  assert.ok(plateau(0.5) > 0.4 && plateau(0.5) < 0.6);

  assert.equal(stageIndexFromProgress(0, 3), 0);
  assert.equal(stageIndexFromProgress(0.5, 3), 1);
  assert.equal(stageIndexFromProgress(1, 3), 2);

  assert.equal(heldProgress(0, 3), 0);
  assert.equal(heldProgress(1, 3), 1);

  assert.equal(stagePosition(1, 3, 0, 3000), 1450);
  assert.equal(journeyScrollLength(3, 1000), 1400);
  assert.equal(keyToStageDelta('ArrowRight'), 1);
  assert.equal(keyToStageDelta('ArrowDown'), 1);
  assert.equal(keyToStageDelta('ArrowLeft'), -1);
  assert.equal(keyToStageDelta('ArrowUp'), -1);
  assert.equal(keyToStageDelta('Enter'), 0);
});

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
    assert.equal(thread.active, 2);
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

test('createJourney pins stages, locks deep-link index until real scroll, handles arrows, and destroys cleanly', () => {
  const prevWin = globalThis.window;
  const prevDoc = globalThis.document;
  const mockWin = createFakeWindow();
  globalThis.window = mockWin;
  globalThis.document = { activeElement: { tagName: 'BODY' }, documentElement: {} };

  try {
    const pushCalls = [];
    const threadProgress = [];
    const activeStates = [];
    const stageChanges = [];
    let finishedCount = 0;
    let triggerConfig = null;
    let killed = false;

    const fakeThread = {
      build() {},
      set(p) { threadProgress.push(p); },
      setActive() {}
    };

    const journey = createJourney({
      root: createFakeNode('div'),
      destinations: THREE_DESTS,
      initialIndex: 1,
      frames: { setScrollPush(v) { pushCalls.push(v); } },
      thread: fakeThread,
      setStage: (i) => stageChanges.push(i),
      onHeroActiveChange: (v) => activeStates.push(v),
      onFinish: () => { finishedCount += 1; },
      createScrollTrigger(cfg) {
        triggerConfig = cfg;
        return {
          start: 0,
          end: 2000,
          isActive: true,
          kill() { killed = true; }
        };
      }
    });

    assert.equal(journey.index, 1);
    assert.equal(journey.pinned, true);

    // Deep link at index 1 must NOT snap back to 0 when initial scrollY === 0
    mockWin.scrollY = 0;
    triggerConfig.onUpdate({ progress: 0, getVelocity: () => 320 });
    assert.equal(journey.index, 1);
    assert.equal(pushCalls.at(-1), 1);

    // Once scrolled past 4px at high progress, stage advances to 2
    mockWin.scrollY = 1200;
    triggerConfig.onUpdate({ progress: 0.8, getVelocity: () => 0 });
    assert.equal(stageChanges.at(-1), 2);
    assert.ok(threadProgress.length >= 2);

    // ArrowLeft scrolls back to stage 1
    mockWin.dispatch('keydown', { key: 'ArrowLeft', preventDefault() {} });
    assert.equal(mockWin.scrollCalls.at(-1).top, journey.posOf(1));

    triggerConfig.onLeave();
    triggerConfig.onEnterBack();
    assert.equal(finishedCount, 1);
    assert.deepEqual(activeStates, [false, true]);

    journey.destroy();
    assert.equal(killed, true);
    assert.equal(mockWin.listenerCount('keydown'), 0);
  } finally {
    globalThis.window = prevWin;
    globalThis.document = prevDoc;
  }
});

test('createTour walks destinations and cancels cleanly on user interaction', async () => {
  const prevWin = globalThis.window;
  const mockWin = createFakeWindow();
  globalThis.window = mockWin;

  try {
    const root = createFakeNode('div');
    const selected = [];
    const scrolled = [];
    let finished = 0;

    // 1) Normal full walkthrough (zero delay)
    const tour = createTour({
      root,
      destinations: THREE_DESTS.slice(0, 2),
      journey: { scrollToStage: (i) => scrolled.push(i) },
      selectLandmark: (i) => selected.push(['L', i]),
      selectDish: (i) => selected.push(['D', i]),
      dismissSelection: () => {},
      onFinish: () => { finished += 1; },
      wait: () => Promise.resolve(),
      dwellMs: { hold: 0, present: 0, gap: 0 }
    });

    const completed = await tour.start();
    assert.equal(completed, true);
    assert.equal(finished, 1);
    assert.deepEqual(scrolled, [0, 1]);
    assert.deepEqual(selected, [['L', 0], ['D', 0]]);
    assert.equal(tour.running, false);

    // 2) Cancel mid-flight via stop() / user interaction
    let resolveWait;
    const tour2 = createTour({
      root,
      destinations: THREE_DESTS,
      journey: { scrollToStage: () => {} },
      onFinish: () => { finished += 1; },
      wait: () => new Promise((res) => { resolveWait = res; })
    });
    const runPromise = tour2.start();
    assert.equal(tour2.running, true);
    assert.ok(TOUR_STOP_EVENTS.includes('wheel'));
    tour2.stop();
    resolveWait();
    const completed2 = await runPromise;
    assert.equal(completed2, false);
    assert.equal(finished, 1);
    tour2.destroy();
  } finally {
    globalThis.window = prevWin;
  }
});

test('initDestinationFrames hero mode mounts journey + thread and tears down cleanly', () => {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const mockWin = createFakeWindow('?skipIntro=1&flat=1');
  globalThis.window = mockWin;
  globalThis.document = {
    body: { appendChild() {} },
    activeElement: { tagName: 'BODY' },
    documentElement: {},
    querySelectorAll: () => [],
    createElement: (tag) => createFakeNode(tag)
  };

  try {
    const map = {
      '.hj-stage': createFakeNode('section', ['hj-stage']),
      '.hj-bg__img': createFakeNode('img'),
      '.hj-wipe': createFakeNode('div'),
      '.hj-bg-wipe': createFakeNode('img'),
      '.hj-frames-canvas': createFakeNode('canvas'),
      '.hj-rail--left .hj-rail__a11y': createFakeNode(),
      '.hj-rail--right .hj-rail__a11y': createFakeNode(),
      '.hj-rail--left .hj-rail__flat': createFakeNode(),
      '.hj-rail--right .hj-rail__flat': createFakeNode(),
      '.hj-jrail': createFakeNode('nav', ['hj-jrail']),
      '.hj-jrail__dots': createFakeNode('ol', ['hj-jrail__dots']),
      '.hj-jrail__svg': createFakeNode('svg', ['hj-jrail__svg']),
      '.hj-thread-path': createFakeNode('path', ['hj-thread-path']),
      '.hj-thread-glow': createFakeNode('path', ['hj-thread-glow']),
      '.hj-jrail__boat': createFakeNode('div', ['hj-jrail__boat']),
      '.hj-userbar': createFakeNode(),
      '.hj-kicker': createFakeNode(),
      '.hj-title': createFakeNode(),
      '.hj-title-base': createFakeNode(),
      '.hj-title-lit': createFakeNode(),
      '.hj-sub': createFakeNode(),
      '.hj-stage-nav': createFakeNode(),
      '.hj-autoplay': createFakeNode('button'),
      '.hj-mrail--left': createFakeNode(),
      '.hj-mrail--right': createFakeNode(),
      '.hj-card': createFakeNode(),
      '.hj-card__close': createFakeNode(),
      '.hj-card__kicker': createFakeNode(),
      '.hj-card__title': createFakeNode(),
      '.hj-card__short': createFakeNode(),
      '.hj-card__meta': createFakeNode(),
      '.hj-card__actions': createFakeNode()
    };
    const root = createFakeNode('div');
    root.querySelector = (sel) => map[sel] || null;
    let triggerKilled = false;

    const ctrl = initDestinationFrames({
      root,
      mode: 'hero',
      destinations: THREE_DESTS,
      createScrollTrigger: () => ({
        start: 0,
        end: 1400,
        isActive: true,
        kill() { triggerKilled = true; }
      })
    });

    assert.equal(ctrl.getState().journeyPinned, true);
    ctrl.setStage(2);
    assert.equal(ctrl.getState().stageIndex, 2);

    ctrl.destroy();
    assert.equal(triggerKilled, true);
    assert.equal(mockWin.listenerCount('keydown'), 0);
    assert.equal(mockWin.listenerCount('resize'), 0);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  }
});

test('journey source files are scoped and contain zero local paths', () => {
  for (const file of ['journey-math.js', 'thread.js', 'journey.js', 'tour.js']) {
    const content = fs.readFileSync(path.resolve(import.meta.dirname, `../src/hero-journey/${file}`), 'utf8');
    assert.doesNotMatch(content, /\/home\//);
  }
});
