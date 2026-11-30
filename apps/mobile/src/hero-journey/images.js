/* =====================================================================
   RESPONSIVE IMAGE HELPERS & FALLBACK CHAIN
   - Thứ tự: local WebP tối ưu (-1280w/-640w) -> original -> placeholder SVG
   - Không bao giờ để vỡ ảnh hay khung polaroid trống.
   ===================================================================== */

const KNOWN_OPT_PREFIXES = [
  '/images/hero-journey/HoiAn/',
  '/images/immersive/destinations/',
  '/images/immersive/monuments/',
  '/images/immersive/cuisine/',
  '/images/immersive/culture/',
  '/images/landmarks/',
  '/images/culture/',
  '/images/journey/'
];

const HERO_BG_SLUGS = new Set([
  'images__hero-journey__HoiAn__mainHoiAn',
  'images__immersive__destinations__hue-hero-desktop',
  'images__immersive__destinations__ha-giang-hero-desktop',
  'images__immersive__destinations__ha-long-hero-desktop',
  'images__immersive__destinations__hoi-an-hero-desktop',
  'images__immersive__destinations__phu-quoc-hero-desktop',
  'images__immersive__destinations__ha-noi-hero-desktop',
  'images__journey__02-ba-na-clouds',
  'images__journey__04-fansipan-clouds'
]);

function makePlaceholderSvgDataUri(label = 'Đang cập nhật ảnh') {
  const safe = String(label || 'Đang cập nhật ảnh')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .slice(0, 32);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="#EFE6D4"/><rect x="28" y="28" width="584" height="424" rx="18" fill="none" stroke="#C8643B" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="8 8"/><text x="320" y="246" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#665B4F">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function resolveResponsiveAsset(url, fallbackLabel = 'Đang cập nhật ảnh') {
  const clean = String(url || '').trim();
  if (!clean) {
    const ph = makePlaceholderSvgDataUri(fallbackLabel);
    return {
      src: ph,
      originalSrc: ph,
      srcset: '',
      sizes: '',
      blurSrc: '',
      webglSrc: ph,
      isPlaceholder: true
    };
  }

  const isKnownLocal = KNOWN_OPT_PREFIXES.some(prefix => clean.startsWith(prefix));
  if (!isKnownLocal) {
    return {
      src: clean,
      originalSrc: clean,
      srcset: '',
      sizes: '',
      blurSrc: '',
      webglSrc: clean,
      isPlaceholder: false
    };
  }

  const slug = clean.replace(/^\//, '').replace(/\//g, '__').replace(/\.[^.]+$/, '');
  const w640 = `/images/opt/${slug}-640w.webp`;
  const w1280 = `/images/opt/${slug}-1280w.webp`;
  const w1920 = `/images/opt/${slug}-1920w.webp`;
  const blurSrc = `/images/opt/${slug}-blur.webp`;
  const srcset = HERO_BG_SLUGS.has(slug)
    ? `${w640} 640w, ${w1280} 1280w, ${w1920} 1920w`
    : `${w640} 640w, ${w1280} 1280w`;

  return {
    src: w1280,
    originalSrc: clean,
    srcset,
    sizes: '(max-width: 767px) 100vw, 60vw',
    blurSrc,
    webglSrc: w1280,
    isPlaceholder: false
  };
}

function applyImageSource(imgEl, rawUrl, { isBackground = false, eager = false, label = '' } = {}) {
  if (!imgEl) return;
  const asset = resolveResponsiveAsset(rawUrl, label || imgEl.alt || 'Đang cập nhật ảnh');
  imgEl.decoding = 'async';
  imgEl.loading = eager ? 'eager' : 'lazy';
  imgEl.dataset.fallbackStage = '0';

  if (asset.blurSrc && !imgEl.dataset.blurred) {
    imgEl.style.backgroundImage = `url("${asset.blurSrc}")`;
    imgEl.style.backgroundSize = 'cover';
    imgEl.style.backgroundPosition = 'center';
    imgEl.dataset.blurred = '1';
  }
  if (asset.srcset) {
    imgEl.srcset = asset.srcset;
    imgEl.sizes = isBackground ? '100vw' : '(max-width: 767px) 44vw, 22vw';
  } else {
    imgEl.removeAttribute('srcset');
    imgEl.removeAttribute('sizes');
  }

  // Fallback chain: local WebP -> original -> neutral placeholder frame
  imgEl.onerror = () => {
    const stage = Number(imgEl.dataset.fallbackStage || '0');
    if (stage === 0 && asset.originalSrc && asset.originalSrc !== asset.src) {
      imgEl.dataset.fallbackStage = '1';
      imgEl.removeAttribute('srcset');
      imgEl.removeAttribute('sizes');
      imgEl.src = asset.originalSrc;
      return;
    }
    if (stage < 2) {
      imgEl.dataset.fallbackStage = '2';
      imgEl.removeAttribute('srcset');
      imgEl.removeAttribute('sizes');
      imgEl.src = makePlaceholderSvgDataUri(label || imgEl.alt || 'Đang cập nhật ảnh');
    }
  };
  imgEl.src = asset.src;
}

const warmedUrls = new Set();

function warmImage(url) {
  if (typeof window === 'undefined' || !url || warmedUrls.has(url)) return;
  warmedUrls.add(url);
  const img = new window.Image();
  img.decoding = 'async';
  const asset = resolveResponsiveAsset(url);
  img.src = window.innerWidth < 768 && asset.srcset ? asset.src : (asset.webglSrc || asset.src);
}

function preloadStagePrimary(dest) {
  if (!dest) return;
  warmImage(dest.bg);
  if (dest.landmarks?.[0]?.img) warmImage(dest.landmarks[0].img);
  if (dest.dishes?.[0]?.img) warmImage(dest.dishes[0].img);
}

function preloadStageAll(dest) {
  if (!dest) return;
  warmImage(dest.bg);
  (dest.landmarks || []).forEach(lm => warmImage(lm?.img));
  (dest.dishes || []).forEach(ds => warmImage(ds?.img));
}

module.exports = {
  makePlaceholderSvgDataUri,
  resolveResponsiveAsset,
  applyImageSource,
  warmImage,
  preloadStagePrimary,
  preloadStageAll
};
