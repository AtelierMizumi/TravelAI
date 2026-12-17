/* =====================================================================
   SITE-WIDE SINGLETON LENIS  — chỉ duy nhất MỘT thực thể cuộn mượt cho toàn ứng dụng

   - Chia sẻ chung giữa Hero Journey và các liên kết neo (anchor) trên trang chủ
   - Tự gắn vào container cuộn hiện hành (wrapper + content) của Expo Router Web
   - Đồng bộ một lần duy nhất với gsap.ticker và ScrollTrigger.update
   - lenis.stop() khóa cuộn trong lúc intro / mở ngăn kéo; lenis.start() mở lại
   ===================================================================== */
import { ensureGsapRegistered } from './gsap-runtime.js';

const defaultEase = t => Math.min(1, 1.001 - Math.pow(2, -10 * t));

class SiteSmoothLenis {
  constructor() {
    this.wrapper = null;
    this.content = null;
    this.stopped = false;
    this.smoothWheel = true;
    this.duration = 1.15;
    this.targetScroll = 0;
    this.animatedScroll = 0;
    this.isScrolling = false;
    this.anim = null;
    this.listeners = new Set();
    this._onWheel = this._handleWheel.bind(this);
    this._onTouchMove = this._handleTouchMove.bind(this);
    this._onNativeScroll = this._handleNativeScroll.bind(this);
    this._tickerBound = false;
    this._raf = this._tick.bind(this);
  }

  bind({ wrapper, content, smoothWheel, duration = 1.15 } = {}) {
    const nextWrapper = wrapper || (typeof window !== 'undefined' ? window : null);
    if (this.wrapper && this.wrapper !== nextWrapper) {
      this.unbind(this.wrapper);
    }
    this.wrapper = nextWrapper;
    this.content = content || null;
    const isCoarseTouch =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    // Touch uses native momentum (syncTouch off); smooth wheel only on non-touch desktop
    this.smoothWheel = typeof smoothWheel === 'boolean' ? smoothWheel && !isCoarseTouch : !isCoarseTouch;
    this.duration = duration;
    this.stopped = false;

    const cur = this.scroll;
    this.targetScroll = cur;
    this.animatedScroll = cur;
    this.anim = null;

    if (this.wrapper && this.wrapper !== window) {
      this.wrapper.classList.add('hj-lenis', 'hj-lenis-smooth');
      this.wrapper.classList.remove('hj-lenis-stopped');
      this.wrapper.addEventListener('wheel', this._onWheel, { passive: false });
      this.wrapper.addEventListener('touchmove', this._onTouchMove, { passive: false });
      this.wrapper.addEventListener('scroll', this._onNativeScroll, { passive: true });
    } else if (typeof window !== 'undefined') {
      window.addEventListener('wheel', this._onWheel, { passive: false });
      window.addEventListener('touchmove', this._onTouchMove, { passive: false });
      window.addEventListener('scroll', this._onNativeScroll, { passive: true });
    }

    if (!this._tickerBound && typeof window !== 'undefined') {
      const { gsap } = ensureGsapRegistered();
      gsap.ticker.add(this._raf);
      this._tickerBound = true;
    }
    return this;
  }

  unbind(expectedWrapper) {
    if (expectedWrapper && this.wrapper !== expectedWrapper) return;
    this.stopped = false;
    this.anim = null;
    this.isScrolling = false;
    if (this.wrapper && this.wrapper !== window) {
      this.wrapper.classList.remove('hj-lenis', 'hj-lenis-smooth', 'hj-lenis-stopped');
      this.wrapper.removeEventListener('wheel', this._onWheel);
      this.wrapper.removeEventListener('touchmove', this._onTouchMove);
      this.wrapper.removeEventListener('scroll', this._onNativeScroll);
    } else if (typeof window !== 'undefined') {
      window.removeEventListener('wheel', this._onWheel);
      window.removeEventListener('touchmove', this._onTouchMove);
      window.removeEventListener('scroll', this._onNativeScroll);
    }
    this.wrapper = null;
    this.content = null;
  }

  get scroll() {
    if (!this.wrapper) return 0;
    return this.wrapper === window ? window.scrollY : this.wrapper.scrollTop;
  }

  get limit() {
    if (!this.wrapper) return 0;
    if (this.wrapper === window) {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }
    return Math.max(0, this.wrapper.scrollHeight - this.wrapper.clientHeight);
  }

  _setScroll(y) {
    if (!this.wrapper) return;
    const clamped = Math.max(0, Math.min(this.limit, y));
    if (this.wrapper === window) window.scrollTo(0, clamped);
    else this.wrapper.scrollTop = clamped;
  }

  _emit() {
    const payload = { scroll: this.scroll, limit: this.limit };
    this.listeners.forEach(fn => fn(payload));
  }

  _handleNativeScroll() {
    if (!this.isScrolling && !this.anim) {
      this.targetScroll = this.scroll;
      this.animatedScroll = this.scroll;
    }
    this._emit();
  }

  _handleTouchMove(e) {
    if (!this.stopped) return;
    if (e.target?.closest?.('[data-lenis-prevent]')) return;
    e.preventDefault();
  }

  _handleWheel(e) {
    if (e.target?.closest?.('[data-lenis-prevent]')) return;
    if (this.stopped) {
      e.preventDefault();
      return;
    }
    if (!this.smoothWheel) return;
    e.preventDefault();
    this.anim = null;
    const mult = e.deltaMode === 1 ? 32 : (e.deltaMode === 2 ? window.innerHeight : 1);
    this.targetScroll = Math.max(0, Math.min(this.limit, this.targetScroll + e.deltaY * mult));
    this.isScrolling = true;
  }

  _tick(timeSec) {
    if (!this.wrapper) return;
    const nowMs = timeSec * 1000;

    if (this.anim) {
      const a = this.anim;
      if (a.startMs === null) a.startMs = nowMs;
      const p = Math.min(1, (nowMs - a.startMs) / Math.max(1, a.duration * 1000));
      const k = (a.easing || defaultEase)(p);
      const next = a.from + (a.to - a.from) * k;
      this.animatedScroll = next;
      this.targetScroll = next;
      this._setScroll(next);
      this._emit();
      if (p >= 1) {
        const done = a.onComplete;
        this.anim = null;
        this.isScrolling = false;
        done && done();
      }
      return;
    }

    if (this.isScrolling && !this.stopped) {
      const diff = this.targetScroll - this.animatedScroll;
      if (Math.abs(diff) < 0.35) {
        this.animatedScroll = this.targetScroll;
        this._setScroll(this.targetScroll);
        this.isScrolling = false;
      } else {
        this.animatedScroll += diff * 0.14;
        this._setScroll(this.animatedScroll);
      }
      this._emit();
    }
  }

  on(event, fn) {
    if (event === 'scroll') this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  off(event, fn) {
    if (event === 'scroll') this.listeners.delete(fn);
  }

  stop() {
    this.stopped = true;
    this.isScrolling = false;
    if (this.wrapper && this.wrapper !== window) {
      this.wrapper.classList.add('hj-lenis-stopped');
    }
  }

  start() {
    this.stopped = false;
    this.targetScroll = this.scroll;
    this.animatedScroll = this.scroll;
    if (this.wrapper && this.wrapper !== window) {
      this.wrapper.classList.remove('hj-lenis-stopped');
    }
  }

  scrollTo(target, opts = {}) {
    if (!this.wrapper) return;
    if (this.stopped && !opts.force) return;

    let to = 0;
    if (typeof target === 'number') {
      to = target;
    } else {
      const el = typeof target === 'string' ? document.querySelector(target) : target;
      if (el && el.getBoundingClientRect) {
        const wr = this.wrapper === window
          ? { top: 0 }
          : this.wrapper.getBoundingClientRect();
        to = el.getBoundingClientRect().top - wr.top + this.scroll + (opts.offset || 0);
      }
    }
    to = Math.max(0, Math.min(this.limit, to));

    if (opts.immediate || !opts.duration) {
      this.anim = null;
      this.isScrolling = false;
      this.targetScroll = to;
      this.animatedScroll = to;
      this._setScroll(to);
      this._emit();
      opts.onComplete && opts.onComplete();
      return;
    }

    this.anim = {
      from: this.scroll,
      to,
      duration: opts.duration,
      easing: opts.easing || defaultEase,
      onComplete: opts.onComplete,
      startMs: null
    };
  }
}

let sharedLenis = null;

export function getSiteLenis(config) {
  if (!sharedLenis) {
    sharedLenis = new SiteSmoothLenis();
    const { ScrollTrigger } = ensureGsapRegistered();
    sharedLenis.on('scroll', () => ScrollTrigger.update());
  }
  if (config?.wrapper) {
    sharedLenis.bind(config);
  }
  return sharedLenis;
}
