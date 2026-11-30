/* =====================================================================
   SINGLE-RENDERER DUAL POLAROID 3D ENGINE (1 WebGLRenderer for both rails)
   - Receives step(t, dt) from shared gsap.ticker (zero standalone rAF)
   - Raycast throttled >= 36ms in pointermove, ignored on touch
   - Supports quality tier ('high' | 'medium') and full GPU cleanup in destroy()
   ===================================================================== */
import * as THREE from 'three';
import { gsap } from './gsap-runtime.js';
import { resolveResponsiveAsset } from './images.js';
import { escapeHtml, isReducedMotion } from './utils.js';

export const FRAME_W = 1.32;
export const FRAME_H = 1.56;
export const RIBBON = 0.19;
export const VGAP = 1.84;
export const BAR_LEN = 1.72;
export const MAX_PENDULUM_RAD = 0.48;

export function stepPendulum(state, push, dtSec, reduceMotion = false) {
  if (reduceMotion) {
    state.a = 0;
    state.va = 0;
    return state;
  }
  const dt = Math.min(Math.max(dtSec || 0.016, 0.001), 0.05);
  state.va += (-9 * state.a - 1.15 * state.va + push) * dt;
  state.a = Math.max(-MAX_PENDULUM_RAD, Math.min(MAX_PENDULUM_RAD, state.a + state.va * dt));
  return state;
}

export function computeRailCenterX(sideKey, worldHalfWidth) {
  const offset = Math.max(2.6, Math.min(4.75, worldHalfWidth * 0.7));
  return sideKey === 'left' ? -offset : offset;
}

export function computePresentedX(sideKey, worldHalfWidth) {
  return (sideKey === 'left' ? -1 : 1) * Math.min(1.65, worldHalfWidth * 0.28);
}

function readHeroTheme() {
  if (typeof window === 'undefined' || !document?.documentElement) {
    return {
      frameBg: '#FFFDF8',
      frameBorder: 'rgba(180, 152, 112, 0.35)',
      frameInk: '#2B2118',
      photoBg: '#EFE6D4',
      pin: '#C99B53',
      sponsoredBg: '#FEF3C7',
      sponsoredBorder: '#F59E0B',
      sponsoredInk: '#92400E',
      ambientLight: '#FFF4DF',
      keyLight: '#FFDFB0',
      dimTarget: 0.55
    };
  }
  const st = getComputedStyle(document.documentElement);
  const v = (name, fb) => st.getPropertyValue(name).trim() || fb;
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    frameBg: v('--hero-frame-bg', dark ? '#222C29' : '#FFFDF8'),
    frameBorder: v('--hero-frame-border', dark ? 'rgba(242,184,99,0.42)' : 'rgba(180,152,112,0.35)'),
    frameInk: v('--hero-frame-ink', dark ? '#FBF4E6' : '#2B2118'),
    photoBg: v('--hero-frame-photo-bg', dark ? '#121817' : '#EFE6D4'),
    pin: v('--hero-frame-pin', dark ? '#F2B863' : '#C99B53'),
    sponsoredBg: v('--hero-sponsored-bg', dark ? '#3B2B14' : '#FEF3C7'),
    sponsoredBorder: v('--hero-sponsored-border', dark ? '#D97706' : '#F59E0B'),
    sponsoredInk: v('--hero-sponsored-ink', dark ? '#FDE68A' : '#92400E'),
    ambientLight: v('--hero-ambient-light', dark ? '#CFDAD4' : '#FFF4DF'),
    keyLight: v('--hero-key-light', dark ? '#FFD493' : '#FFDFB0'),
    dimTarget: dark ? 0.46 : 0.55
  };
}

let cachedShadowTex = null;
function getSoftShadowTexture() {
  if (cachedShadowTex) return cachedShadowTex;
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const g = cv.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 18, 64, 64, 62);
  grad.addColorStop(0, 'rgba(12, 8, 5, 0.48)');
  grad.addColorStop(0.65, 'rgba(12, 8, 5, 0.2)');
  grad.addColorStop(1, 'rgba(12, 8, 5, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  cachedShadowTex = new THREE.CanvasTexture(cv);
  return cachedShadowTex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makePolaroidTexture(item) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 2;

  let loadedImg = null;
  let loadFailed = false;

  function paint(img) {
    loadedImg = img || loadedImg;
    const t = readHeroTheme();
    g.clearRect(0, 0, 512, 512);
    const pad = 22;
    const cardW = 512 - pad * 2;
    const cardH = 512 - pad * 2;
    roundRect(g, pad, pad, cardW, cardH, 20);
    g.fillStyle = t.frameBg;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = t.frameBorder;
    g.stroke();

    g.beginPath();
    g.arc(256, pad + 13, 5, 0, Math.PI * 2);
    g.fillStyle = t.pin;
    g.fill();

    const ix = pad + 22;
    const iy = pad + 26;
    const iw = cardW - 44;
    const ih = cardH - 108;
    g.save();
    roundRect(g, ix, iy, iw, ih, 10);
    g.clip();
    if (loadedImg && loadedImg.naturalWidth) {
      const ir = loadedImg.naturalWidth / loadedImg.naturalHeight;
      const br = iw / ih;
      let sx = 0;
      let sy = 0;
      let sw = loadedImg.naturalWidth;
      let sh = loadedImg.naturalHeight;
      if (ir > br) {
        sw = sh * br;
        sx = (loadedImg.naturalWidth - sw) / 2;
      } else {
        sh = sw / br;
        sy = ((loadedImg.naturalHeight - sh) * 2) / 5;
      }
      g.drawImage(loadedImg, sx, sy, sw, sh, ix, iy, iw, ih);
    } else {
      g.fillStyle = t.photoBg;
      g.fillRect(ix, iy, iw, ih);
      g.fillStyle = t.frameInk;
      g.globalAlpha = 0.65;
      g.font = '500 18px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(
        item.isPlaceholder || loadFailed || !item.img ? 'Đang cập nhật ảnh' : item.name,
        ix + iw / 2,
        iy + ih / 2
      );
      g.globalAlpha = 1;
    }
    g.restore();

    g.fillStyle = t.frameInk;
    g.font = '500 24px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const rawName = String(item.name || '');
    const label = rawName.length > 24 ? `${rawName.slice(0, 23)}…` : rawName;
    g.fillText(label, 256, iy + ih + 42);

    if (item.isSponsored) {
      const badge = (item.sponsoredBadge || 'TÀI TRỢ').toUpperCase();
      g.font = '700 16px system-ui, sans-serif';
      const bw = Math.max(82, g.measureText(badge).width + 20);
      roundRect(g, ix + iw - bw - 10, iy + 10, bw, 28, 8);
      g.fillStyle = t.sponsoredBg;
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = t.sponsoredBorder;
      g.stroke();
      g.fillStyle = t.sponsoredInk;
      g.fillText(badge, ix + iw - bw / 2 - 10, iy + 24);
    }
    tex.needsUpdate = true;
  }

  tex._repaint = () => paint(loadedImg);
  paint(null);
  if (item.img && !item.isPlaceholder) {
    const asset = resolveResponsiveAsset(item.img, item.name);
    const src = asset.webglSrc || asset.src;
    const img = new Image();
    if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => paint(img);
    img.onerror = () => {
      loadFailed = true;
      paint(null);
    };
    img.src = src;
  }
  return tex;
}

function syncA11yButtons(a11yBox, items, side, onPick) {
  if (!a11yBox) return;
  const kind = side === 'left' ? 'Thắng cảnh' : 'Ẩm thực';
  a11yBox.innerHTML = items
    .map(
      (it, i) => `
      <button type="button" class="hj-rail-a11y__btn" data-i="${i}" aria-pressed="false"
        aria-label="${escapeHtml(kind)}: ${escapeHtml(it.name)} — ${escapeHtml(it.short || '')}">
        <span>${escapeHtml(it.name)}</span>
      </button>`
    )
    .join('');
  a11yBox.onclick = (e) => {
    const btn = e.target.closest('button');
    if (btn) {
      e.stopPropagation();
      onPick && onPick(+btn.dataset.i, btn);
    }
  };
}

function markPressed(container, activeIdx) {
  if (!container) return;
  container.querySelectorAll('[data-i]').forEach((el) => {
    const on = +el.dataset.i === activeIdx;
    el.classList.toggle('is-on', on);
    el.setAttribute('aria-pressed', String(on));
  });
}

export function createDualFrames3D({
  rootEl,
  canvas,
  leftA11yBox,
  rightA11yBox,
  leftItems = [],
  rightItems = [],
  qualitySpec = { maxPixelRatio: 1.5, shadowPlanes: true },
  onHoverSide = () => {},
  onPickLeft = () => {},
  onPickRight = () => {},
  onOutside = () => {},
  onLand = () => {}
}) {
  const reduceMotion = isReducedMotion();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: (qualitySpec.maxPixelRatio || 1.5) > 1.2,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, qualitySpec.maxPixelRatio || 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  let activeTheme = readHeroTheme();
  const scene = new THREE.Scene();
  const ambientLight = new THREE.AmbientLight(activeTheme.ambientLight, 1.4);
  scene.add(ambientLight);
  const keyLight = new THREE.DirectionalLight(activeTheme.keyLight, 1.8);
  keyLight.position.set(4, 8, 12);
  scene.add(keyLight);
  renderer.setClearColor(0x000000, 0);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 16);

  const root = new THREE.Group();
  scene.add(root);

  const brassMat = new THREE.MeshStandardMaterial({
    color: activeTheme.pin,
    metalness: 0.72,
    roughness: 0.28
  });
  const barGeo = new THREE.CylinderGeometry(0.036, 0.036, BAR_LEN, 16);
  barGeo.rotateZ(Math.PI / 2);
  const ballGeo = new THREE.SphereGeometry(0.08, 16, 10);
  const spineGeo = new THREE.CylinderGeometry(0.022, 0.022, 7.2, 12);
  const planeGeo = new THREE.PlaneGeometry(FRAME_W, FRAME_H);
  const ribbonGeo = new THREE.PlaneGeometry(0.045, RIBBON);
  ribbonGeo.translate(0, -RIBBON / 2, 0);
  const ribbonMatBase = new THREE.MeshStandardMaterial({
    color: activeTheme.frameBg,
    roughness: 0.48,
    side: THREE.DoubleSide,
    transparent: true
  });

  const leftSpine = new THREE.Mesh(spineGeo, brassMat);
  const rightSpine = new THREE.Mesh(spineGeo, brassMat);
  root.add(leftSpine, rightSpine);

  let shadowEnabled = Boolean(qualitySpec.shadowPlanes);
  let destroyed = false;
  let visible = true;
  let paused = false;
  let scrollAcc = 0;
  let hover = null;
  let lastPointerX = null;
  let wind = 0;
  let lastRaycastAt = 0;

  const sides = {
    left: { items: [], B: [], presented: -1, box: leftA11yBox, onPick: onPickLeft },
    right: { items: [], B: [], presented: -1, box: rightA11yBox, onPick: onPickRight }
  };

  function worldHalfWidth() {
    const vH = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    return (vH * camera.aspect) / 2;
  }

  function clearSide(sideKey) {
    const st = sides[sideKey];
    st.B.forEach((b) => {
      gsap.killTweensOf(b);
      root.remove(b.barGroup, b.pivot);
      if (b.shadowMesh) root.remove(b.shadowMesh);
      b.tex?.dispose();
      b.frontMat?.dispose();
      b.ribbon?.material?.dispose();
      b.shadowMat?.dispose();
    });
    st.B = [];
    st.presented = -1;
    if (st.box) {
      st.box.onclick = null;
      st.box.innerHTML = '';
    }
  }

  function buildSide(sideKey, list) {
    clearSide(sideKey);
    const st = sides[sideKey];
    const isLeft = sideKey === 'left';
    st.items = [...list];
    const n = st.items.length;
    const baseX = computeRailCenterX(sideKey, worldHalfWidth());
    const baseTilt = (isLeft ? -4 : 4) * (Math.PI / 180);

    if (sideKey === 'left') leftSpine.position.set(baseX - 0.88, 0, -0.08);
    else rightSpine.position.set(baseX + 0.88, 0, -0.08);

    syncA11yButtons(st.box, st.items, sideKey, (idx, btn) => st.onPick(idx, btn));

    st.B = st.items.map((it, i) => {
      const tex = makePolaroidTexture(it);
      const gap = n >= 4 ? 1.54 : VGAP;
      const hangX = baseX + (i % 2 ? (isLeft ? 0.09 : -0.09) : 0);
      const hangY = ((n - 1) / 2 - i) * gap - 0.14 + RIBBON + FRAME_H / 2;

      const barGroup = new THREE.Group();
      barGroup.position.set(hangX, hangY, 0);
      barGroup.add(new THREE.Mesh(barGeo, brassMat));
      for (const s of [-1, 1]) {
        const ball = new THREE.Mesh(ballGeo, brassMat);
        ball.position.x = (s * BAR_LEN) / 2;
        barGroup.add(ball);
      }
      root.add(barGroup);

      const pivot = new THREE.Group();
      root.add(pivot);

      const frontMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 1,
        color: new THREE.Color(1, 1, 1)
      });

      const frontMesh = new THREE.Mesh(planeGeo, frontMat);
      frontMesh.position.set(0, -(RIBBON + FRAME_H / 2), 0.004);
      frontMesh.userData = { side: sideKey, index: i };

      const backMesh = new THREE.Mesh(planeGeo, frontMat);
      backMesh.position.set(0, -(RIBBON + FRAME_H / 2), -0.004);
      backMesh.rotation.y = Math.PI;
      backMesh.userData = { side: sideKey, index: i };

      pivot.add(frontMesh, backMesh);

      const ribbon = new THREE.Mesh(ribbonGeo, ribbonMatBase.clone());
      pivot.add(ribbon);

      let shadowMesh = null;
      let shadowMat = null;
      if (shadowEnabled) {
        shadowMat = new THREE.MeshBasicMaterial({
          map: getSoftShadowTexture(),
          transparent: true,
          opacity: 0.42,
          depthWrite: false
        });
        shadowMesh = new THREE.Mesh(planeGeo, shadowMat);
        root.add(shadowMesh);
      }

      return {
        side: sideKey,
        i,
        item: it,
        tex,
        frontMat,
        barGroup,
        pivot,
        ribbon,
        shadowMesh,
        shadowMat,
        hangX,
        hangY,
        baseTilt,
        a: (Math.random() - 0.5) * 0.05,
        va: (Math.random() - 0.5) * 0.14,
        pres: 0,
        bounce: 0,
        spread: 0,
        flip: isLeft ? 1 : -1,
        flyX: 0,
        flyY: 0,
        flyRot: 0,
        alpha: 1,
        dimMix: 1
      };
    });
  }

  function syncA11yPositions() {
    if (!canvas.clientWidth) return;
    const v = new THREE.Vector3();
    for (const sideKey of ['left', 'right']) {
      const st = sides[sideKey];
      if (!st.box) continue;
      const btns = st.box.querySelectorAll('.hj-rail-a11y__btn');
      st.B.forEach((b, idx) => {
        const btn = btns[idx];
        if (!btn) return;
        v.set(b.hangX, b.hangY - (RIBBON + FRAME_H / 2), 0).project(camera);
        btn.style.left = `${(v.x * 0.5 + 0.5) * canvas.clientWidth}px`;
        btn.style.top = `${(-v.y * 0.5 + 0.5) * canvas.clientHeight}px`;
      });
    }
  }

  function layoutSlotsOnResize() {
    const hw = worldHalfWidth();
    for (const sideKey of ['left', 'right']) {
      const isLeft = sideKey === 'left';
      const baseX = computeRailCenterX(sideKey, hw);
      if (sideKey === 'left') leftSpine.position.set(baseX - 0.88, 0, -0.08);
      else rightSpine.position.set(baseX + 0.88, 0, -0.08);
      sides[sideKey].B.forEach((b, i) => {
        b.hangX = baseX + (i % 2 ? (isLeft ? 0.09 : -0.09) : 0);
      });
    }
  }

  function resize() {
    if (destroyed) return;
    const w = canvas.clientWidth || rootEl?.clientWidth || 1;
    const h = canvas.clientHeight || rootEl?.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    layoutSlotsOnResize();
    syncA11yPositions();
  }

  buildSide('left', leftItems);
  buildSide('right', rightItems);
  resize();

  const mouse = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();

  function allPickMeshes() {
    const out = [];
    for (const sideKey of ['left', 'right']) {
      sides[sideKey].B.forEach((b) => {
        if (b.alpha > 0.4) {
          out.push(b.pivot.children[0], b.pivot.children[1]);
        }
      });
    }
    return out;
  }

  function raycastAtEvent(e) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    mouse.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    );
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(allPickMeshes(), false);
    const top = hits[0]?.object?.userData;
    return top ? { side: top.side, index: top.index } : null;
  }

  const onPointerMove = (e) => {
    if (e.pointerType === 'touch' || paused || destroyed) return;
    if (lastPointerX !== null) wind += e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    const now = performance.now();
    if (now - lastRaycastAt < 36) return;
    lastRaycastAt = now;
    const nextHover = raycastAtEvent(e);
    const changed =
      (nextHover?.side || null) !== (hover?.side || null) ||
      (nextHover?.index ?? -1) !== (hover?.index ?? -1);
    if (changed) {
      hover = nextHover;
      canvas.style.cursor = hover ? 'pointer' : '';
      onHoverSide(Boolean(hover));
    }
  };

  const onPointerLeave = () => {
    lastPointerX = null;
    if (hover) {
      hover = null;
      canvas.style.cursor = '';
      onHoverSide(false);
    }
  };

  const onCanvasClick = (e) => {
    if (paused || destroyed) return;
    const hit = raycastAtEvent(e);
    if (hit) {
      e.stopPropagation();
      sides[hit.side]?.onPick(hit.index);
    } else if (sides.left.presented >= 0 || sides.right.presented >= 0) {
      onOutside();
    }
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('click', onCanvasClick);

  function notifyLand(sideKey, b) {
    if (destroyed) return;
    const presentX = computePresentedX(sideKey, worldHalfWidth());
    const r = canvas.getBoundingClientRect();
    const v = new THREE.Vector3(presentX, -(RIBBON + FRAME_H / 2), 4.1).project(camera);
    onLand(
      r.left + (v.x * 0.5 + 0.5) * r.width,
      r.top + (-v.y * 0.5 + 0.5) * r.height,
      b.item
    );
  }

  function present(sideKey, i) {
    if (destroyed) return;
    const otherSide = sideKey === 'left' ? 'right' : 'left';
    if (sides[otherSide].presented >= 0 && i >= 0) {
      present(otherSide, -1);
    }
    const st = sides[sideKey];
    if (!st || i === st.presented) return;

    if (st.presented >= 0 && st.B[st.presented]) {
      gsap.to(st.B[st.presented], {
        pres: 0,
        bounce: 0,
        duration: 0.72,
        ease: 'power3.inOut',
        overwrite: true
      });
    }
    st.presented = i;
    markPressed(st.box, i);

    st.B.forEach((b, k) => {
      gsap.to(b, {
        spread: i < 0 ? 0 : k === i ? 0 : (k < i ? 1 : -1) * 0.48,
        duration: 0.85,
        ease: 'power3.inOut',
        overwrite: 'auto'
      });
    });

    if (i >= 0 && st.B[i]) {
      const b = st.B[i];
      b.flip = b.a >= 0 ? 1 : -1;
      gsap.to(b, {
        pres: 1,
        duration: reduceMotion ? 0.35 : 0.95,
        ease: 'power3.inOut',
        overwrite: 'auto',
        onComplete: () => {
          if (reduceMotion) notifyLand(sideKey, b);
        }
      });
      if (!reduceMotion) {
        gsap.fromTo(
          b,
          { bounce: 0 },
          {
            bounce: 0.08,
            duration: 0.22,
            delay: 0.7,
            ease: 'power2.out',
            onComplete: () => {
              if (destroyed) return;
              gsap.to(b, { bounce: 0, duration: 0.4, ease: 'back.out(3)' });
              notifyLand(sideKey, b);
            }
          }
        );
      }
      [i - 1, i + 1].forEach((k) => st.B[k] && (st.B[k].va += (k < i ? -1 : 1) * 0.7));
    }
  }

  function flyOut(sideKey) {
    if (destroyed) return;
    present(sideKey, -1);
    const isLeft = sideKey === 'left';
    const outX = isLeft ? -3.2 : 3.2;
    const outRot = ((isLeft ? -18 : 18) * Math.PI) / 180;
    sides[sideKey].B.forEach((b, k) => {
      gsap.killTweensOf(b);
      gsap.to(b, {
        flyX: outX,
        flyY: 0.35,
        flyRot: outRot,
        alpha: 0,
        duration: 0.38,
        delay: k * 0.035,
        ease: 'power3.in'
      });
    });
  }

  function dropIn(sideKey, newItems) {
    if (destroyed) return;
    const isLeft = sideKey === 'left';
    buildSide(sideKey, newItems);
    syncA11yPositions();
    sides[sideKey].B.forEach((b, k) => {
      b.flyX = 0;
      b.flyY = 4.6 + k * 0.5;
      b.flyRot = ((isLeft ? -14 : 14) * Math.PI) / 180;
      b.alpha = 0;
      b.va = (isLeft ? 1 : -1) * (0.6 + k * 0.14);
      gsap.to(b, { alpha: 1, duration: 0.3, delay: k * 0.06, ease: 'power2.out' });
      gsap.to(b, {
        flyY: 0,
        flyRot: 0,
        duration: reduceMotion ? 0.45 : 1.25,
        delay: k * 0.06,
        ease: reduceMotion ? 'power2.out' : 'elastic.out(1, 0.45)'
      });
    });
  }

  function step(elapsedSec, dtSec) {
    if (destroyed || paused || !visible) return;
    const dt = Math.min(Math.max(dtSec || 0.016, 0.001), 0.05);
    const t = elapsedSec || 0;
    const hw = worldHalfWidth();

    wind *= 0.84;
    scrollAcc *= 0.86;

    for (const sideKey of ['left', 'right']) {
      const isLeft = sideKey === 'left';
      const st = sides[sideKey];
      const presentX = computePresentedX(sideKey, hw);
      const presentY = -0.05 + (RIBBON + FRAME_H / 2);
      const presentZ = 4.1;

      for (const b of st.B) {
        let push =
          scrollAcc * (isLeft ? 0.012 : -0.012) +
          Math.sin(t * 0.72 + b.i * 1.65) * 0.048;
        if (hover && hover.side === sideKey && hover.index === b.i) {
          push += wind * 0.014;
        }
        stepPendulum(b, push, dt, reduceMotion);

        const p = b.pres;
        const hx = b.hangX + b.flyX;
        const hy = b.hangY + b.spread * 0.68 + b.flyY;
        const hz = -Math.abs(b.spread) * 0.42;

        b.barGroup.position.set(b.hangX + b.flyX * 0.4, b.hangY + b.spread * 0.68, -0.04);
        b.pivot.position.set(
          hx + (presentX - hx) * p,
          hy + (presentY - hy) * p + Math.sin(p * Math.PI) * 0.8 + b.bounce,
          hz + (presentZ - hz) * p
        );
        b.pivot.scale.setScalar(1 + b.bounce * 0.55);
        b.pivot.rotation.z = (b.baseTilt + b.a) * (1 - p) + b.flyRot;
        b.pivot.rotation.y = b.flip * Math.PI * p + Math.sin(t * 0.65) * 0.04 * p;
        b.ribbon.material.opacity = (1 - Math.min(1, p * 3)) * b.alpha;

        const anyPresented = sides.left.presented >= 0 || sides.right.presented >= 0;
        const isBehind = anyPresented && !(st.presented === b.i);
        const targetDim = isBehind ? activeTheme.dimTarget : 1;
        b.dimMix += (targetDim - b.dimMix) * 0.14;
        b.frontMat.color.setRGB(b.dimMix, b.dimMix, b.dimMix);
        b.frontMat.opacity = b.alpha * (isBehind ? 0.72 : 1);

        if (b.shadowMesh && b.shadowMat) {
          b.shadowMesh.visible = shadowEnabled;
          if (shadowEnabled) {
            b.shadowMesh.position.set(
              b.pivot.position.x + (isLeft ? 0.2 : -0.2) + p * 0.16,
              b.pivot.position.y - (RIBBON + FRAME_H / 2) - 0.16,
              b.pivot.position.z - 0.48 - p * 0.7
            );
            b.shadowMesh.rotation.copy(b.pivot.rotation);
            b.shadowMat.opacity = (0.42 - p * 0.15) * b.alpha;
          }
        }
      }
    }

    renderer.render(scene, camera);
  }

  function syncTheme() {
    if (destroyed) return;
    activeTheme = readHeroTheme();
    ambientLight.color.set(activeTheme.ambientLight);
    keyLight.color.set(activeTheme.keyLight);
    brassMat.color.set(activeTheme.pin);
    ribbonMatBase.color.set(activeTheme.frameBg);
    for (const sideKey of ['left', 'right']) {
      sides[sideKey].B.forEach((b) => {
        b.tex._repaint?.();
        b.ribbon.material.color.set(activeTheme.frameBg);
      });
    }
  }

  const onThemeEvent = () => syncTheme();
  if (typeof window !== 'undefined') {
    window.addEventListener('travelai:theme-change', onThemeEvent);
  }

  return {
    renderer,
    step,
    resize,
    syncTheme,
    setVisible(v) {
      visible = Boolean(v);
    },
    setPaused(p) {
      paused = Boolean(p);
    },
    applyQuality(spec) {
      if (!spec || destroyed) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, spec.maxPixelRatio || 1.25));
      shadowEnabled = Boolean(spec.shadowPlanes);
    },
    setScrollPush(acc) {
      scrollAcc = Math.max(-16, Math.min(16, acc));
    },
    present,
    flyOut,
    dropIn,
    getPresented(sideKey) {
      return sides[sideKey]?.presented ?? -1;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('travelai:theme-change', onThemeEvent);
      }
      clearSide('left');
      clearSide('right');
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onCanvasClick);
      barGeo.dispose();
      ballGeo.dispose();
      spineGeo.dispose();
      planeGeo.dispose();
      ribbonGeo.dispose();
      brassMat.dispose();
      ribbonMatBase.dispose();
      if (cachedShadowTex) {
        cachedShadowTex.dispose();
        cachedShadowTex = null;
      }
      renderer.dispose();
    }
  };
}
