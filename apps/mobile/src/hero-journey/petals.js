/* =====================================================================
   ĐỐM ĐÈN LỒNG & CÁNH HOA GIẤY BAY (chạy trên cùng 1 đồng hồ gsap.ticker)
   Tự giới hạn hạt theo profile chất lượng, dừng xử lý khi mảng rỗng.
   ===================================================================== */
import { isReducedMotion } from './utils.js';

function getThemePetalColors() {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !document?.documentElement ||
    typeof getComputedStyle !== 'function'
  ) {
    return [
      ['#FFE6A3', '#E89B3C'],
      ['#FFD1A6', '#D96B43'],
      ['#FFF4DC', '#E6BE7A'],
      ['#F7B7C2', '#D85A76']
    ];
  }
  const st = getComputedStyle(document.documentElement);
  const p1 = st.getPropertyValue('--hero-petal-1').trim() || '#FFE6A3';
  const p2 = st.getPropertyValue('--hero-petal-2').trim() || '#D96B43';
  const p3 = st.getPropertyValue('--hero-petal-3').trim() || '#FFF4DC';
  const p4 = st.getPropertyValue('--hero-petal-4').trim() || '#D85A76';
  return [
    [p1, p2],
    [p3, p1],
    [p1, p4],
    [p3, p2]
  ];
}

export function createPetals(canvas, maxParticles = 46) {
  const g = canvas?.getContext?.('2d') || null;
  if (!g) {
    return {
      get activeCount() {
        return 0;
      },
      setMaxParticles() {},
      step() {},
      burst() {},
      rain() {},
      destroy() {
        canvas?.remove?.();
      }
    };
  }

  const reduce = isReducedMotion();
  const P = [];
  let W = 0;
  let H = 0;
  let dpr = 1;
  let destroyed = false;
  let cap = Math.max(0, maxParticles | 0);
  let lastCleared = true;

  function size() {
    if (destroyed) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth || 1280;
    H = window.innerHeight || 720;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  size();
  window.addEventListener('resize', size);

  function spawn(x, y, vx, vy) {
    if (destroyed || cap <= 0 || reduce) return;
    if (P.length >= cap) P.shift();
    const palette = getThemePetalColors();
    const [c1, c2] = palette[(Math.random() * palette.length) | 0];
    P.push({
      x,
      y,
      vx,
      vy,
      c1,
      c2,
      rot: Math.random() * 6.28,
      vrot: (Math.random() - 0.5) * 5,
      size: 8 + Math.random() * 11,
      life: 0,
      max: 2.6 + Math.random() * 2.0,
      phase: Math.random() * 6.28
    });
  }

  function drawPetal(p, alpha) {
    g.save();
    g.globalAlpha = alpha;
    g.translate(p.x, p.y);
    g.rotate(p.rot);
    g.scale(1, 0.55 + 0.45 * Math.sin(p.life * 3 + p.phase));
    const s = p.size;
    const grad = g.createLinearGradient(0, -s, 0, s);
    grad.addColorStop(0, p.c1);
    grad.addColorStop(1, p.c2);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, s);
    g.bezierCurveTo(s * 0.9, s * 0.2, s * 0.6, -s, 0, -s * 0.8);
    g.bezierCurveTo(-s * 0.6, -s, -s * 0.9, s * 0.2, 0, s);
    g.fill();
    g.restore();
  }

  return {
    get activeCount() {
      return P.length;
    },
    setMaxParticles(nextCap) {
      cap = Math.max(0, nextCap | 0);
      if (cap === 0) {
        P.length = 0;
        if (!lastCleared) {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, canvas.width, canvas.height);
          lastCleared = true;
        }
      } else if (P.length > cap) {
        P.length = cap;
      }
    },
    step(dtSec) {
      if (destroyed || !P.length) {
        if (!lastCleared) {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.clearRect(0, 0, canvas.width, canvas.height);
          lastCleared = true;
        }
        return;
      }
      const dt = Math.min(Math.max(dtSec || 0.016, 0.001), 0.05);
      lastCleared = false;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.life += dt;
        p.vx *= Math.pow(0.25, dt);
        p.vy = p.vy * Math.pow(0.35, dt) + 115 * dt;
        p.x += (p.vx + Math.sin(p.life * 2.2 + p.phase) * 40) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        const alpha = Math.min(1, p.life * 4) * Math.max(0, 1 - p.life / p.max);
        if (alpha <= 0 || p.y > H + 40) {
          P.splice(i, 1);
          continue;
        }
        drawPetal(p, alpha);
      }
    },
    burst(x, y, n = 34, power = 1) {
      if (reduce || destroyed || cap <= 0) return;
      const count = Math.min(n, cap);
      for (let i = 0; i < count; i++) {
        const a = Math.random() * 6.28;
        const sp = (180 + Math.random() * 460) * power;
        spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 150);
      }
    },
    rain(n = 1) {
      if (reduce || destroyed || cap <= 0) return;
      const count = Math.min(n, Math.max(0, cap - P.length));
      for (let i = 0; i < count; i++) {
        spawn(Math.random() * W, -20, (Math.random() - 0.3) * 40, 38 + Math.random() * 56);
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      P.length = 0;
      window.removeEventListener('resize', size);
      canvas.remove();
    }
  };
}
