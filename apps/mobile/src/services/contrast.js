// Plain JavaScript like hero-journey/data.js, so node tests can load hero-sync.ts without a bundler.

/**
 * Red, green, blue and alpha of a `#rrggbb` or `rgba()` color; null when it is something else.
 * @param {string} value
 * @returns {number[] | null}
 */
function parseColor(value) {
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim())?.[1];
  if (hex) return [...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)), 1];
  const rgba = /^rgba?\(([\d.\s,]+)\)$/i.exec(value.trim())?.[1].split(",").map(Number);
  return rgba && rgba.length >= 3 && rgba.every(Number.isFinite) ? [rgba[0], rgba[1], rgba[2], rgba[3] ?? 1] : null;
}

/** @param {number[]} rgb */
function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG contrast ratio. A translucent background is first laid over `under`.
 * @param {string} text
 * @param {string} background
 * @param {string} [under]
 * @returns {number}
 */
export function contrastRatio(text, background, under = "#ffffff") {
  const fg = parseColor(text), bg = parseColor(background), base = parseColor(under);
  if (!fg || !bg || !base) return 1;
  const a = luminance(fg.slice(0, 3));
  const b = luminance([0, 1, 2].map((i) => bg[i] * bg[3] + base[i] * (1 - bg[3])));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * The same hue, lightened only as far as small text on a dark background needs.
 * @param {string | null | undefined} color
 * @param {string} background
 * @param {string} fallback used when `color` cannot be read
 * @param {number} [min]
 * @returns {string}
 */
export function readableOnDark(color, background, fallback, min = 4.5) {
  const rgb = parseColor(color || "");
  if (!color || !rgb) return fallback;
  if (contrastRatio(color, background) >= min) return color;
  for (let step = 1; step <= 20; step += 1) {
    const hex = `#${rgb.slice(0, 3).map((v) => Math.round(v + ((255 - v) * step) / 20).toString(16).padStart(2, "0")).join("")}`;
    if (contrastRatio(hex, background) >= min) return hex;
  }
  return fallback;
}
