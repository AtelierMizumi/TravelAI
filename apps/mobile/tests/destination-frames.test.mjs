import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PENDULUM_RAD,
  computePresentedX,
  computeRailCenterX,
  stepPendulum
} from '../src/hero-journey/frames3d.js';
import {
  createDualFlatFrames,
  normalizeRailItems,
  shouldUseFlatFrames
} from '../src/hero-journey/flat-frames.js';
import { initDestinationFrames } from '../src/hero-journey/destination-frames.js';

function createClassList(initial = []) {
  const set = new Set(initial);
  return {
    add(...names) {
      names.forEach((n) => set.add(n));
    },
    remove(...names) {
      names.forEach((n) => set.delete(n));
    },
    toggle(name, force) {
      if (force === undefined) {
        if (set.has(name)) {
          set.delete(name);
          return false;
        }
        set.add(name);
        return true;
      }
      if (force) set.add(name);
      else set.delete(name);
      return Boolean(force);
    },
    contains(name) {
      return set.has(name);
    },
    toArray() {
      return [...set];
    }
  };
}

function createFakeElement(tag = 'div', classes = []) {
  const listeners = new Map();
  const attrs = new Map();
  const styleProps = new Map();
  let html = '';
  let removed = false;
  const children = [];

  const el = {
    tagName: tag.toUpperCase(),
    classList: createClassList(classes),
    dataset: {},
    hidden: false,
    textContent: '',
    style: {
      setProperty(k, v) {
        styleProps.set(k, v);
      },
      removeProperty(k) {
        styleProps.delete(k);
      },
      getPropertyValue(k) {
        return styleProps.get(k) || '';
      }
    },
    setAttribute(k, v) {
      attrs.set(k, String(v));
    },
    getAttribute(k) {
      return attrs.get(k) ?? null;
    },
    removeAttribute(k) {
      attrs.delete(k);
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    listenerCount(type) {
      return listeners.get(type)?.size || 0;
    },
    dispatch(type, event = {}) {
      const fns = [...(listeners.get(type) || [])];
      fns.forEach((fn) => fn(event));
    },
    get innerHTML() {
      return html;
    },
    set innerHTML(val) {
      html = String(val);
      children.length = 0;
      const matches = [...html.matchAll(/data-i="(\d+)"/g)];
      matches.forEach((m) => {
        const btn = createFakeElement('button', ['hj-pframe']);
        btn.dataset.i = m[1];
        children.push(btn);
      });
    },
    querySelectorAll(sel) {
      if (sel === '[data-i]') return children;
      return [];
    },
    querySelector(sel) {
      const m = sel.match(/^\[data-i="(\d+)"\]$/);
      if (m) return children.find((c) => c.dataset.i === m[1]) || null;
      return null;
    },
    getBoundingClientRect() {
      return { left: 100, top: 120, width: 140, height: 180 };
    },
    remove() {
      removed = true;
    },
    get isRemoved() {
      return removed;
    }
  };
  return el;
}

function createFakeStageRoot() {
  const nodes = {
    '.hj-stage': createFakeElement('section', ['hj-stage']),
    '.hj-bg__img': createFakeElement('img', ['hj-bg__img']),
    '.hj-frames-canvas': createFakeElement('canvas', ['hj-frames-canvas']),
    '.hj-rail--left .hj-rail__a11y': createFakeElement('div', ['hj-rail__a11y']),
    '.hj-rail--right .hj-rail__a11y': createFakeElement('div', ['hj-rail__a11y']),
    '.hj-rail--left .hj-rail__flat': createFakeElement('div', ['hj-rail__flat']),
    '.hj-rail--right .hj-rail__flat': createFakeElement('div', ['hj-rail__flat']),
    '.hj-userbar': createFakeElement('div', ['hj-userbar']),
    '.hj-kicker': createFakeElement('p', ['hj-kicker']),
    '.hj-title-base': createFakeElement('span', ['hj-title-base']),
    '.hj-title-lit': createFakeElement('span', ['hj-title-lit']),
    '.hj-sub': createFakeElement('p', ['hj-sub']),
    '.hj-stage-nav': createFakeElement('nav', ['hj-stage-nav']),
    '.hj-mrail--left': createFakeElement('div', ['hj-mrail']),
    '.hj-mrail--right': createFakeElement('div', ['hj-mrail']),
    '.hj-card': createFakeElement('article', ['hj-card']),
    '.hj-card__close': createFakeElement('button', ['hj-card__close']),
    '.hj-card__kicker': createFakeElement('span', ['hj-card__kicker']),
    '.hj-card__title': createFakeElement('h2', ['hj-card__title']),
    '.hj-card__short': createFakeElement('p', ['hj-card__short']),
    '.hj-card__meta': createFakeElement('p', ['hj-card__meta']),
    '.hj-card__actions': createFakeElement('div', ['hj-card__actions'])
  };

  const root = createFakeElement('div');
  root.querySelector = (sel) => nodes[sel] || null;
  root._nodes = nodes;
  return root;
}

function createMockWindow(search = '') {
  const listeners = new Map();
  return {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 2,
    location: { search },
    matchMedia: () => ({ matches: false }),
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    listenerCount(type) {
      return listeners.get(type)?.size || 0;
    },
    dispatch(type, event) {
      [...(listeners.get(type) || [])].forEach((fn) => fn(event));
    }
  };
}

const SAMPLE_DEST = {
  slug: 'hoi-an',
  name: 'Hội An',
  province: 'Đà Nẵng',
  kicker: 'Di sản phố cổ',
  sub: 'Đèn lồng thắp sáng bên sông Hoài',
  accent: '#C8643C',
  hero: '/images/hero-journey/HoiAn/mainHoiAn.jpg',
  landmarks: [
    { id: 'chua-cau', name: 'Chùa Cầu', img: '/images/landmarks/chua_cau_hoi_an.jpg', short: 'Biểu tượng phố cổ' },
    { id: 'hoi-quan', name: 'Hội quán Phúc Kiến', img: '/images/hero-journey/HoiAn/phucKien.jpg', short: 'Kiến trúc cổ' }
  ],
  dishes: [
    { id: 'cao-lau', name: 'Cao Lầu', img: '/images/culture/cao-lau.jpg', short: 'Sợi mì vàng đặc trưng' }
  ]
};

test('stepPendulum damps oscillations, clamps radians, and zeroes on reduced motion', () => {
  const state = { a: 0.2, va: 0 };
  for (let i = 0; i < 120; i += 1) {
    stepPendulum(state, 0, 0.016, false);
  }
  assert.ok(Math.abs(state.a) < 0.12, 'damped pendulum decays toward rest');

  const extreme = { a: 0.45, va: 20 };
  stepPendulum(extreme, 50, 0.05, false);
  assert.equal(extreme.a, MAX_PENDULUM_RAD);

  stepPendulum(extreme, 10, 0.016, true);
  assert.equal(extreme.a, 0);
  assert.equal(extreme.va, 0);
});

test('rail and presented world coordinates mirror cleanly across left and right rails', () => {
  const hw = 6;
  assert.equal(computeRailCenterX('left', hw), -computeRailCenterX('right', hw));
  assert.ok(computeRailCenterX('left', hw) < 0);
  assert.equal(computePresentedX('left', hw), -computePresentedX('right', hw));
  assert.ok(computePresentedX('right', hw) > 0);
});

test('normalizeRailItems falls back to placeholder when items are empty', () => {
  const fallback = normalizeRailItems([], 'thắng cảnh');
  assert.equal(fallback.length, 1);
  assert.equal(fallback[0].isPlaceholder, true);
  const kept = normalizeRailItems(SAMPLE_DEST.landmarks, 'thắng cảnh');
  assert.equal(kept.length, 2);
  assert.equal(kept[0].name, 'Chùa Cầu');
});

test('shouldUseFlatFrames honors ?flat=1, missing WebGL, mobile width, and desktop 3D', () => {
  assert.equal(shouldUseFlatFrames({ search: '?flat=1', viewportWidth: 1440, webglSupported: true }), true);
  assert.equal(shouldUseFlatFrames({ search: '', viewportWidth: 1440, webglSupported: false }), true);
  assert.equal(shouldUseFlatFrames({ search: '', viewportWidth: 390, webglSupported: true }), true);
  assert.equal(shouldUseFlatFrames({ search: '', viewportWidth: 1440, webglSupported: true, coarsePointer: false }), false);
});

test('createDualFlatFrames handles mutually exclusive selection, dimming class, and destroy()', () => {
  const rootEl = createFakeElement('div');
  const leftEl = createFakeElement('div');
  const rightEl = createFakeElement('div');
  const landed = [];

  const flat = createDualFlatFrames({
    rootEl,
    leftContainer: leftEl,
    rightContainer: rightEl,
    leftItems: SAMPLE_DEST.landmarks,
    rightItems: SAMPLE_DEST.dishes,
    onLand: (_x, _y, item) => landed.push(item.name)
  });

  assert.equal(leftEl.listenerCount('click'), 1);
  assert.equal(rightEl.listenerCount('click'), 1);

  flat.present('left', 1);
  assert.equal(flat.getPresented('left'), 1);
  assert.equal(flat.getPresented('right'), -1);
  assert.equal(rootEl.classList.contains('hj-has-selection'), true);
  assert.equal(landed.at(-1), 'Hội quán Phúc Kiến');

  flat.present('right', 0);
  assert.equal(flat.getPresented('left'), -1);
  assert.equal(flat.getPresented('right'), 0);
  assert.equal(landed.at(-1), 'Cao Lầu');

  flat.destroy();
  assert.equal(leftEl.listenerCount('click'), 0);
  assert.equal(rightEl.listenerCount('click'), 0);
  assert.equal(rootEl.classList.contains('hj-has-selection'), false);
  assert.equal(leftEl.innerHTML, '');
});

test('initDestinationFrames uses ONE WebGL canvas for both rails and cleans up in destroy()', () => {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const mockWin = createMockWindow('');
  globalThis.window = mockWin;
  globalThis.document = {
    createElement: () => ({ getContext: () => ({}) })
  };

  try {
    const root = createFakeStageRoot();
    let created3DCount = 0;
    let disposed3DCount = 0;
    const presentedCalls = [];

    const ctrl = initDestinationFrames({
      root,
      mode: 'hero',
      destinations: [SAMPLE_DEST],
      createFrames3D(opts) {
        created3DCount += 1;
        assert.equal(opts.leftItems.length, 2);
        assert.equal(opts.rightItems.length, 1);
        return {
          step() {},
          resize() {},
          setVisible() {},
          dropIn() {},
          present(side, i) {
            presentedCalls.push([side, i]);
          },
          destroy() {
            disposed3DCount += 1;
          }
        };
      }
    });

    assert.equal(created3DCount, 1, 'single WebGL engine drives both rails');
    assert.equal(ctrl.isFlat, false);
    assert.equal(root.classList.contains('hj-root'), true);
    assert.equal(root.classList.contains('hj-root--page'), false);
    assert.equal(mockWin.listenerCount('resize'), 1);
    assert.equal(mockWin.listenerCount('keydown'), 1);

    ctrl.selectLandmark(0);
    assert.deepEqual(presentedCalls.at(-1), ['left', 0]);
    assert.equal(root._nodes['.hj-card'].hidden, false);

    mockWin.dispatch('keydown', { key: 'Escape' });
    assert.equal(root._nodes['.hj-card'].hidden, true);

    ctrl.destroy();
    ctrl.destroy();
    assert.equal(disposed3DCount, 1, 'destroy() is idempotent and disposes GPU engine once');
    assert.equal(mockWin.listenerCount('resize'), 0);
    assert.equal(mockWin.listenerCount('keydown'), 0);
    assert.equal(root.classList.contains('hj-root'), false);
    assert.equal(root.innerHTML, '');
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  }
});

test('initDestinationFrames falls back to flat-DOM in page mode when WebGL throws or ?flat=1', () => {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  globalThis.window = createMockWindow('');
  globalThis.document = {
    createElement: () => ({ getContext: () => ({}) })
  };

  try {
    const root = createFakeStageRoot();
    const ctrl = initDestinationFrames({
      root,
      mode: 'page',
      destination: SAMPLE_DEST,
      createFrames3D() {
        throw new Error('WebGL context lost');
      }
    });

    assert.equal(ctrl.mode, 'page');
    assert.equal(ctrl.isFlat, true);
    assert.equal(root.classList.contains('hj-root--page'), true);
    assert.equal(root.classList.contains('hj-flat-mode'), true);
    assert.equal(root._nodes['.hj-frames-canvas'].isRemoved, true);

    ctrl.selectDish(0);
    assert.equal(root._nodes['.hj-card__title'].textContent, 'Cao Lầu');
    assert.equal(root.classList.contains('hj-has-selection'), true);

    ctrl.destroy();
    assert.equal(root.classList.contains('hj-flat-mode'), false);
    assert.equal(root.classList.contains('hj-root--page'), false);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  }
});
