/* Các hàm nhỏ dùng chung cho Hero Journey (tiền tố .hj- để không đụng CSS toàn cục) */
export const $ = (s, r = document) => r ? r.querySelector(s) : null;
export const $$ = (s, r = document) => r ? [...r.querySelectorAll(s)] : [];
export const wait = ms => new Promise(r => setTimeout(r, ms));
/** Names and descriptions come from the catalogue; markup built from them must show them as text. */
export function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
export const isReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Tách chữ thành từng ký tự <span class="hj-ch"> bên trong <span class="hj-word"> */
export function splitChars(el) {
  if (!el) return [];
  const text = (el.textContent || '').normalize('NFC');
  el.setAttribute('aria-label', text);
  el.innerHTML = text.split(' ').map(w =>
    `<span class="hj-word" aria-hidden="true">${Array.from(w).map(c => `<span class="hj-ch">${escapeHtml(c)}</span>`).join('')}</span>`
  ).join(' ');
  return $$('.hj-ch', el);
}
