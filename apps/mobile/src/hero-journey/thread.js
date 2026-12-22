/* =====================================================================
   SỢI CHỈ HÀNH TRÌNH & THUYỀN ĐÈN LỒNG  (tiền tố .hj- + hàm destroy)
   ===================================================================== */
import { $, $$, escapeHtml } from './utils.js';

export function createThread({ root, destinations, onSelect }) {
  const wrap = $('.hj-jrail', root);
  const dotsList = $('.hj-jrail__dots', root);
  const svg = $('.hj-jrail__svg', root);
  const path = $('.hj-thread-path', root);
  const glow = $('.hj-thread-glow', root);
  const boat = $('.hj-jrail__boat', root);

  let len = 0, progress = 0, resizeTimer = 0;

  dotsList.innerHTML = destinations.map((d, i) => `
    <li>
      <button type="button" class="hj-jrail__dot ${i === 0 ? 'is-on' : ''}" data-i="${i}"
        aria-pressed="${i === 0}" aria-label="Đi tới ${escapeHtml(d.key)}">
        <span class="hj-jrail__pip" aria-hidden="true"></span>
        <span class="hj-jrail__lbl">${escapeHtml(d.key)}</span>
      </button>
    </li>`).join('');

  const onClick = e => {
    const b = e.target.closest('button');
    if (b && onSelect) { e.stopPropagation(); onSelect(+b.dataset.i); }
  };
  dotsList.addEventListener('click', onClick);

  function build() {
    if (!wrap || !wrap.offsetHeight) return;
    const w = wrap.offsetWidth || 44, h = wrap.offsetHeight || 220;
    const pips = $$('.hj-jrail__pip', dotsList);
    if (!pips.length) return;

    const wr = wrap.getBoundingClientRect();
    const pts = pips.map((p, i) => {
      const pr = p.getBoundingClientRect();
      return [
        pr.left + pr.width / 2 - wr.left + (i % 2 ? 3 : -2),
        pr.top + pr.height / 2 - wr.top
      ];
    });

    let [px, py] = pts[0];
    let d = `M ${px} ${py}`;
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i], my = (py + y) / 2;
      d += ` C ${px + 6} ${my}, ${x - 6} ${my}, ${x} ${y}`;
      px = x; py = y;
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', d);
    glow.setAttribute('d', d);
    len = path.getTotalLength() || 1;
    [path, glow].forEach(el => { el.style.strokeDasharray = len; });
    set(progress);
  }

  function set(p) {
    progress = Math.max(0, Math.min(1, p));
    if (!len) return;
    const off = len * (1 - progress);
    path.style.strokeDashoffset = off;
    glow.style.strokeDashoffset = off;
    const pt = path.getPointAtLength(Math.max(0.001, len * progress));
    boat.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
  }

  function setActive(idx) {
    $$('.hj-jrail__dot', dotsList).forEach((b, k) => {
      const on = k === idx;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(build, 80); };
  window.addEventListener('resize', onResize);
  const initTimer = setTimeout(build, 50);

  return {
    build,
    set,
    setActive,
    destroy() {
      clearTimeout(resizeTimer);
      clearTimeout(initTimer);
      dotsList.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
    }
  };
}
