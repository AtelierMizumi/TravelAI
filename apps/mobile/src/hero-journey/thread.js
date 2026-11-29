/* =====================================================================
   JOURNEY PROGRESS THREAD & LANTERN BOAT (reused from hero-journey thread.js)
   Null-safe so it degrades cleanly when the rail markup is absent.
   ===================================================================== */
import { $, $$, escapeHtml } from './utils.js';

export function createThread({ root, destinations = [], onSelect, listenResize = true }) {
  const wrap = $('.hj-jrail', root);
  const dotsList = $('.hj-jrail__dots', root);
  const svg = $('.hj-jrail__svg', root);
  const path = $('.hj-thread-path', root);
  const glow = $('.hj-thread-glow', root);
  const boat = $('.hj-jrail__boat', root);

  let len = 0;
  let progress = 0;
  let active = 0;
  let resizeTimer = 0;
  let destroyed = false;

  const label = (d) => d?.key || d?.name || d?.province || '';

  if (dotsList) {
    dotsList.innerHTML = destinations
      .map(
        (d, i) => `
      <li>
        <button type="button" class="hj-jrail__dot ${i === 0 ? 'is-on' : ''}" data-i="${i}"
          aria-pressed="${i === 0}" aria-label="Đi tới ${escapeHtml(label(d))}">
          <span class="hj-jrail__pip" aria-hidden="true"></span>
          <span class="hj-jrail__lbl">${escapeHtml(label(d))}</span>
        </button>
      </li>`
      )
      .join('');
  }

  const onClick = (e) => {
    const b = e.target?.closest?.('button[data-i]');
    if (b && onSelect) {
      e.stopPropagation?.();
      onSelect(Number(b.dataset.i));
    }
  };
  dotsList?.addEventListener('click', onClick);

  function set(p) {
    progress = Math.max(0, Math.min(1, Number(p) || 0));
    if (!len || !path) return progress;
    const off = len * (1 - progress);
    path.style.strokeDashoffset = off;
    if (glow) glow.style.strokeDashoffset = off;
    if (boat && typeof path.getPointAtLength === 'function') {
      const pt = path.getPointAtLength(Math.max(0.001, len * progress));
      boat.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
    }
    return progress;
  }

  function build() {
    if (destroyed || !wrap || !wrap.offsetHeight || !dotsList || !path || !svg) return;
    const w = wrap.offsetWidth || 44;
    const h = wrap.offsetHeight || 220;
    const pips = $$('.hj-jrail__pip', dotsList);
    if (!pips.length) return;

    const wr = wrap.getBoundingClientRect();
    const pts = pips.map((p, i) => {
      const pr = p.getBoundingClientRect();
      return [pr.left + pr.width / 2 - wr.left + (i % 2 ? 3 : -2), pr.top + pr.height / 2 - wr.top];
    });

    let [px, py] = pts[0];
    let d = `M ${px} ${py}`;
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i];
      const my = (py + y) / 2;
      d += ` C ${px + 6} ${my}, ${x - 6} ${my}, ${x} ${y}`;
      px = x;
      py = y;
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', d);
    glow?.setAttribute('d', d);
    len = (typeof path.getTotalLength === 'function' && path.getTotalLength()) || 1;
    [path, glow].filter(Boolean).forEach((el) => {
      el.style.strokeDasharray = len;
    });
    set(progress);
  }

  function setActive(idx) {
    active = idx;
    if (!dotsList) return;
    $$('.hj-jrail__dot', dotsList).forEach((b, k) => {
      const on = k === idx;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  const scheduleBuild = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 80);
  };
  if (listenResize) {
    window.addEventListener('resize', scheduleBuild);
  }
  const initTimer = setTimeout(build, 50);

  return {
    build,
    scheduleBuild,
    set,
    setActive,
    get progress() {
      return progress;
    },
    get active() {
      return active;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimeout(resizeTimer);
      clearTimeout(initTimer);
      dotsList?.removeEventListener('click', onClick);
      if (listenResize) {
        window.removeEventListener('resize', scheduleBuild);
      }
    }
  };
}
