/* =====================================================================
   CHẾ ĐỘ TỰ CHẠY  (tái sử dụng từ tour.js + tự dọn sạch khi unmount)
   ===================================================================== */
import { $, wait } from './utils.js';

export function createTour({
  root,
  lenis,
  journey,
  destinations,
  selectLandmark,
  selectDish,
  dismissSelection,
  detail,
  heroGlow,
  onFinish
}) {
  const STOP_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  let running = false, runId = 0, listenTimer = 0;

  function stop() {
    if (!running) return;
    running = false;
    runId++;
    clearTimeout(listenTimer);
    root.classList.remove('hj-is-auto');
    STOP_EVENTS.forEach(k => window.removeEventListener(k, stop, true));
    if (detail.isOpen) detail.close();
    lenis.scrollTo(lenis.scroll, { immediate: true, force: true });
  }

  const go = (y, d) => new Promise(res => lenis.scrollTo(y, {
    duration: d,
    force: true,
    onComplete: res,
    easing: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  }));
  const STOPPED = Symbol('stopped');

  async function start() {
    if (running || root.classList.contains('hj-is-loading')) return;
    running = true;
    const id = ++runId, alive = () => running && id === runId;
    const step = async p => { const v = await p; if (!alive()) throw STOPPED; return v; };

    root.classList.add('hj-is-auto');
    listenTimer = setTimeout(() => {
      if (alive()) STOP_EVENTS.forEach(k => window.addEventListener(k, stop, true));
    }, 400);

    try {
      dismissSelection();
      await step(go(0, 1.0));
      await step(heroGlow.sweep(1.8));
      await step(wait(450));

      selectLandmark(0);
      await step(wait(2200));
      selectDish(0);
      await step(wait(2000));

      detail.open(destinations[0].dishes[0], 'dish', destinations[0]);
      await step(wait(800));
      await step(detail.type('Hẹn một chiều đèn lồng bên sông Hoài!', alive));
      await step(wait(1100));
      detail.close();
      dismissSelection();
      await step(wait(650));

      for (let i = 1; i < destinations.length; i++) {
        await step(go(journey.posOf(i), 1.5));
        await step(wait(1500));
        if (i % 2 === 1) selectDish(0); else selectLandmark(0);
        await step(wait(1900));
        dismissSelection();
        await step(wait(450));
      }

      if (onFinish) onFinish();
      await step(go(journey.st.end + 180, 1.7));
      await step(wait(600));
      stop();
    } catch (e) {
      if (e !== STOPPED) { console.error(e); stop(); }
    }
  }

  const btn = $('.hj-autoplay', root);
  const onClick = e => { e.stopPropagation(); start(); };
  btn?.addEventListener('click', onClick);

  return {
    start,
    stop,
    get running() { return running; },
    destroy() {
      stop();
      btn?.removeEventListener('click', onClick);
    }
  };
}
