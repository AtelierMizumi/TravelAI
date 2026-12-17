// Native (expo-image / Glide) cannot load site-relative paths such as
// "/images/hero-journey/...". Glide throws an uncaught IllegalArgumentException
// and the whole app process is killed. Resolve them against the web origin,
// and return null for anything that cannot be resolved so the caller skips the image.
const ABSOLUTE_SCHEME = /^(https?:|data:|file:|content:|asset:)/i;

export function toNativeImageUri(raw, webOrigin) {
  if (!raw) return null;
  const value = String(raw).trim();
  if (!value) return null;
  if (ABSOLUTE_SCHEME.test(value)) return value;
  if (!value.startsWith('/') || !webOrigin) return null;
  return `${String(webOrigin).replace(/\/+$/, '')}${value}`;
}
