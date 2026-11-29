import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  INTRO_SESSION_KEY,
  buildCircularHoleMask,
  buildIntroMarkup,
  createHeroGlow,
  createKenBurnsController,
  playCircularReveal,
  shouldSkipIntro
} from '../src/hero-journey/intro-layout.js';
import { createPetals } from '../src/hero-journey/petals.js';
import { initDestinationFrames } from '../src/hero-journey/destination-frames.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    }
  };
}

function createFakeEl(classes = []) {
  const classSet = new Set(classes);
  const styleMap = new Map();
  const children = [];
  let removed = false;
  const el = {
    className: classes.join(' '),
    classList: {
      add(...xs) { xs.forEach((x) => classSet.add(x)); },
      remove(...xs) { xs.forEach((x) => classSet.delete(x)); },
      contains(x) { return classSet.has(x); },
      toggle(x, force) {
        if (force === undefined) {
          if (classSet.has(x)) { classSet.delete(x); return false; }
          classSet.add(x); return true;
        }
        if (force) classSet.add(x); else classSet.delete(x);
        return Boolean(force);
      }
    },
    style: {
      webkitMaskImage: '',
      maskImage: '',
      transform: '',
      setProperty(k, v) { styleMap.set(k, v); },
      getPropertyValue(k) { return styleMap.get(k) || ''; },
      removeProperty(k) { styleMap.delete(k); }
    },
    textContent: '',
    innerHTML: '',
    hidden: false,
    dataset: {},
    parentNode: null,
    children,
    setAttribute() {},
    removeAttribute() {},
    addEventListener() {},
    removeEventListener() {},
    appendChild(child) {
      child.parentNode = el;
      children.push(child);
      return child;
    },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    getBoundingClientRect() {
      return { left: 100, top: 200, width: 300, height: 80, right: 400 };
    },
    remove() {
      removed = true;
      if (el.parentNode?.children) {
        const idx = el.parentNode.children.indexOf(el);
        if (idx >= 0) el.parentNode.children.splice(idx, 1);
      }
    },
    get isRemoved() { return removed; }
  };
  return el;
}

test('shouldSkipIntro skips for page mode, ?skipIntro=1, deepLink, or seen session', () => {
  const empty = createMemoryStorage();
  const seen = createMemoryStorage({ [INTRO_SESSION_KEY]: '1' });

  assert.equal(shouldSkipIntro({ mode: 'hero', search: '', deepLink: null, storage: empty }), false);
  assert.equal(shouldSkipIntro({ mode: 'page', search: '', deepLink: null, storage: empty }), true);
  assert.equal(shouldSkipIntro({ mode: 'hero', search: '?skipIntro=1', deepLink: null, storage: empty }), true);
  assert.equal(shouldSkipIntro({ mode: 'hero', search: '', deepLink: { destIndex: 1 }, storage: empty }), true);
  assert.equal(shouldSkipIntro({ mode: 'hero', search: '', deepLink: null, storage: seen }), true);
});

test('buildIntroMarkup renders SVG ring and buildCircularHoleMask builds radial-gradient mask', () => {
  const html = buildIntroMarkup({ mono: ['T', 'A'], introLine: 'Khám phá Hội An' });
  assert.match(html, /class="hj-intro"/);
  assert.match(html, /class="hj-intro__ring"/);
  assert.match(html, /<circle cx="100" cy="100" r="92"\/>/);
  assert.match(html, /Khám phá Hội An/);

  const mask = buildCircularHoleMask(240);
  assert.equal(mask, 'radial-gradient(circle at 50% 50%, transparent 240px, #000 241.5px)');
});

test('createHeroGlow tracks cursor coordinates into --mx and --my custom properties', () => {
  const titleEl = createFakeEl(['hj-title']);
  const litEl = createFakeEl(['hj-title-lit']);
  const glow = createHeroGlow(titleEl, litEl);

  glow.spot(250, 240);
  assert.equal(litEl.style.getPropertyValue('--mx'), '150px');
  assert.equal(litEl.style.getPropertyValue('--my'), '40px');
});

test('createKenBurnsController starts only when reduced motion is off and stops cleanly', () => {
  const bgEl = createFakeEl(['hj-bg__img']);

  const reduced = createKenBurnsController(bgEl, { reduceMotion: true });
  reduced.start();
  assert.equal(reduced.isRunning, false);
  assert.equal(bgEl.classList.contains('hj-bg--kenburns'), false);

  const normal = createKenBurnsController(bgEl, { reduceMotion: false });
  normal.start();
  assert.equal(normal.isRunning, true);
  assert.equal(bgEl.classList.contains('hj-bg--kenburns'), true);
  normal.destroy();
  assert.equal(normal.isRunning, false);
  assert.equal(bgEl.classList.contains('hj-bg--kenburns'), false);
});

test('playCircularReveal applies radial-gradient mask and completes immediately under reduced motion', () => {
  const prevWindow = globalThis.window;
  globalThis.window = { innerWidth: 1280, innerHeight: 720 };
  try {
    const root = createFakeEl(['hj-root', 'hj-is-loading']);
    const intro = createFakeEl(['hj-intro']);
    root.querySelector = (sel) => (sel === '.hj-intro' ? intro : null);
    const storage = createMemoryStorage();
    let completed = false;

    playCircularReveal({
      root,
      reduceMotion: true,
      storage,
      onComplete: () => { completed = true; }
    });

    assert.match(intro.style.maskImage, /^radial-gradient\(circle at 50% 50%, transparent /);
    assert.equal(intro.isRemoved, true);
    assert.equal(root.classList.contains('hj-is-loading'), false);
    assert.equal(storage.getItem(INTRO_SESSION_KEY), '1');
    assert.equal(completed, true);
  } finally {
    globalThis.window = prevWindow;
  }
});

test('createPetals caps particles, respects reduced motion, and cleans up listener on destroy', () => {
  const prevWindow = globalThis.window;
  const listeners = new Map();
  let reducedFlag = false;
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    matchMedia: (q) => ({ matches: q.includes('prefers-reduced-motion') ? reducedFlag : false }),
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    }
  };

  const makeCanvas = () => {
    let removed = false;
    const ctx = {
      save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      beginPath() {}, moveTo() {}, bezierCurveTo() {}, fill() {},
      setTransform() {}, clearRect() {},
      createLinearGradient: () => ({ addColorStop() {} })
    };
    return {
      width: 0,
      height: 0,
      getContext: () => ctx,
      remove() { removed = true; },
      get isRemoved() { return removed; }
    };
  };

  try {
    const cv1 = makeCanvas();
    const petals = createPetals(cv1, 10);
    petals.burst(400, 300, 30, 1);
    assert.equal(petals.activeCount, 10, 'particle count stays within configured cap');
    petals.step(0.016);
    petals.destroy();
    assert.equal(cv1.isRemoved, true);
    assert.equal(listeners.get('resize')?.size || 0, 0);

    reducedFlag = true;
    const cv2 = makeCanvas();
    const petalsReduced = createPetals(cv2, 20);
    petalsReduced.burst(400, 300, 20, 1);
    assert.equal(petalsReduced.activeCount, 0, 'reduced motion disables petal spawning');
    petalsReduced.destroy();
  } finally {
    globalThis.window = prevWindow;
  }
});

test('initDestinationFrames mounts cursor/petals inside root, tracks pointer, and tears down cleanly in destroy()', () => {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const winListeners = new Map();
  const bodyAppended = [];

  globalThis.window = {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    location: { search: '?skipIntro=1&flat=1' },
    sessionStorage: createMemoryStorage(),
    matchMedia: (q) => ({ matches: q.includes('pointer: fine') }),
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    }
  };
  globalThis.document = {
    body: {
      appendChild(node) { bodyAppended.push(node); }
    },
    querySelectorAll() {
      throw new Error('Must not query global DOM for .hj-cursor or .hj-petals');
    },
    createElement: (tag) => {
      const el = createFakeEl([tag]);
      if (tag === 'canvas') {
        el.getContext = () => ({
          save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
          beginPath() {}, moveTo() {}, bezierCurveTo() {}, fill() {},
          setTransform() {}, clearRect() {},
          createLinearGradient: () => ({ addColorStop() {} })
        });
      }
      return el;
    }
  };

  function makeRoot() {
    const nodes = {
      '.hj-stage': createFakeEl(['hj-stage']),
      '.hj-bg__img': createFakeEl(['hj-bg__img']),
      '.hj-frames-canvas': createFakeEl(['hj-frames-canvas']),
      '.hj-rail--left .hj-rail__a11y': createFakeEl(),
      '.hj-rail--right .hj-rail__a11y': createFakeEl(),
      '.hj-rail--left .hj-rail__flat': createFakeEl(),
      '.hj-rail--right .hj-rail__flat': createFakeEl(),
      '.hj-userbar': createFakeEl(),
      '.hj-kicker': createFakeEl(),
      '.hj-title': createFakeEl(['hj-title']),
      '.hj-title-base': createFakeEl(['hj-title-base']),
      '.hj-title-lit': createFakeEl(['hj-title-lit']),
      '.hj-sub': createFakeEl(),
      '.hj-stage-nav': createFakeEl(),
      '.hj-mrail--left': createFakeEl(),
      '.hj-mrail--right': createFakeEl(),
      '.hj-card': createFakeEl(),
      '.hj-card__close': createFakeEl(),
      '.hj-card__kicker': createFakeEl(),
      '.hj-card__title': createFakeEl(),
      '.hj-card__short': createFakeEl(),
      '.hj-card__meta': createFakeEl(),
      '.hj-card__actions': createFakeEl()
    };
    const root = createFakeEl();
    root.querySelector = (sel) => nodes[sel] || null;
    root._nodes = nodes;
    return root;
  }

  try {
    const root = makeRoot();
    const ctrl = initDestinationFrames({ root, mode: 'hero' });
    assert.equal(ctrl.getState().skipIntro, true);
    assert.equal(ctrl.getState().kenBurnsRunning, true);
    assert.equal(bodyAppended.length, 0, 'overlays mount inside root instead of document.body');
    const cursorNode = root.children.find((n) => n.className === 'hj-cursor');
    const petalsNode = root.children.find((n) => n.className === 'hj-petals');
    assert.ok(cursorNode, 'cursor mounted in root');
    assert.ok(petalsNode, 'petals mounted in root');

    const moveHandlers = [...(winListeners.get('pointermove') || [])];
    assert.equal(moveHandlers.length, 1);
    moveHandlers[0]({ pointerType: 'mouse', clientX: 220, clientY: 235 });
    assert.equal(root._nodes['.hj-title-lit'].style.getPropertyValue('--mx'), '120px');
    assert.equal(root._nodes['.hj-title-lit'].style.getPropertyValue('--my'), '35px');

    ctrl.destroy();
    assert.equal(winListeners.get('pointermove')?.size || 0, 0);
    assert.equal(winListeners.get('resize')?.size || 0, 0);
    assert.equal(cursorNode.isRemoved, true);
    assert.equal(petalsNode.isRemoved, true);

    // Two overlapping instances isolate their own cursor & petals nodes
    const rootA = makeRoot();
    const rootB = makeRoot();
    const ctrlA = initDestinationFrames({ root: rootA, mode: 'hero' });
    const ctrlB = initDestinationFrames({ root: rootB, mode: 'page' });

    const cursorA = rootA.children.find((n) => n.className === 'hj-cursor');
    const petalsA = rootA.children.find((n) => n.className === 'hj-petals');
    const cursorB = rootB.children.find((n) => n.className === 'hj-cursor');
    const petalsB = rootB.children.find((n) => n.className === 'hj-petals');
    assert.ok(cursorA && petalsA && cursorB && petalsB);
    assert.notEqual(cursorA, cursorB);
    assert.notEqual(petalsA, petalsB);
    assert.equal(cursorA.isRemoved, false, 'mounting B must not remove A overlays');
    assert.equal(petalsA.isRemoved, false);

    ctrlA.destroy();
    assert.equal(cursorA.isRemoved, true);
    assert.equal(petalsA.isRemoved, true);
    assert.equal(cursorB.isRemoved, false, 'destroying A keeps B overlays intact');
    assert.equal(petalsB.isRemoved, false);

    ctrlB.destroy();
    assert.equal(cursorB.isRemoved, true);
    assert.equal(petalsB.isRemoved, true);
    assert.equal(winListeners.get('pointermove')?.size || 0, 0);
    assert.equal(winListeners.get('resize')?.size || 0, 0);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  }
});

test('style.css defines scoped intro ring, lit-title radial mask, and reduced-motion rule without blue hexes', () => {
  const cssPath = path.resolve(import.meta.dirname, '../src/hero-journey/style.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  assert.match(css, /\.hj-intro__ring\s+circle/);
  assert.match(css, /\.hj-title-lit\s*\{[\s\S]*radial-gradient\(circle 16vw at var\(--mx/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.doesNotMatch(css, /#1180C0|#0EA5E9|#2563EB/i);
});
