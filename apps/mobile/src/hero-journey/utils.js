/* Shared DOM & motion helpers for DestinationFrames / Hero Journey (.hj- scoped) */
export const $ = (selector, root = typeof document !== 'undefined' ? document : null) =>
  root ? root.querySelector(selector) : null;

export const $$ = (selector, root = typeof document !== 'undefined' ? document : null) =>
  root ? [...root.querySelectorAll(selector)] : [];

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const isReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function splitChars(el) {
  if (!el) return [];
  const text = (el.textContent || '').normalize('NFC');
  el.setAttribute('aria-label', text);
  el.innerHTML = text
    .split(' ')
    .map(
      (word) =>
        `<span class="hj-word" aria-hidden="true">${Array.from(word)
          .map((ch) => `<span class="hj-ch">${escapeHtml(ch)}</span>`)
          .join('')}</span>`
    )
    .join(' ');
  return $$('.hj-ch', el);
}
