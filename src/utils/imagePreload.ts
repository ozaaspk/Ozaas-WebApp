const loadedImageUrls = new Set<string>();
const pendingImageLoads = new Map<string, Promise<void>>();

/**
 * Rewrites local Thermex product & hero JPG URLs to their pre-generated
 * `.jpg.webp` companions (5–6x smaller, avg ~8KB each) so both static hosts
 * like Netlify and Express serve ultra-fast WebP assets with zero extra latency.
 */
export function toFastMediaUrl(src?: string | null): string {
  if (!src) return '';
  if (/^\/assets\/thermex\/[^?#]+\.jpg$/i.test(src)) {
    return `${src}.webp`;
  }
  return src;
}

/**
 * Computes relative luminance (0..1) of a #RRGGBB hex color for crisp swatch border contrast.
 */
function getHexLuminance(hex?: string | null): number | null {
  if (!hex) return null;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightSwatch(hex?: string | null): boolean {
  const lum = getHexLuminance(hex);
  return lum !== null && lum > 0.78;
}

export function isDarkSwatch(hex?: string | null): boolean {
  const lum = getHexLuminance(hex);
  return lum !== null && lum < 0.08;
}

/**
 * Preloads a single image URL once (upgrading Thermex JPGs to `.jpg.webp`),
 * keeping a dedupe set so catalog photos and variant finishes swap instantaneously.
 */
export function preloadImage(
  src?: string | null,
  highPriority = false
): Promise<void> {
  if (!src || typeof window === 'undefined') return Promise.resolve();
  const fastUrl = toFastMediaUrl(src);
  if (!fastUrl || loadedImageUrls.has(fastUrl)) return Promise.resolve();

  const existing = pendingImageLoads.get(fastUrl);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    if (highPriority && 'fetchPriority' in img) {
      (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority =
        'high';
    }

    const markDone = () => {
      loadedImageUrls.add(fastUrl);
      pendingImageLoads.delete(fastUrl);
      resolve();
    };

    img.onload = markDone;
    img.onerror = () => {
      pendingImageLoads.delete(fastUrl);
      resolve();
    };
    img.src = fastUrl;

    if (img.complete && img.naturalWidth > 0) {
      markDone();
    }
  });

  pendingImageLoads.set(fastUrl, promise);
  return promise;
}

export function markImageLoaded(src?: string | null): void {
  if (!src) return;
  loadedImageUrls.add(toFastMediaUrl(src));
  loadedImageUrls.add(src);
}

export function isImagePreloaded(src?: string | null): boolean {
  if (!src) return false;
  return loadedImageUrls.has(toFastMediaUrl(src)) || loadedImageUrls.has(src);
}

/**
 * Preloads an array of image URLs cleanly without duplicates.
 */
export function preloadImages(
  urls: (string | undefined | null)[],
  highPriority = false
): void {
  for (const url of urls) {
    if (!url) continue;
    const fastUrl = toFastMediaUrl(url);
    if (fastUrl && !loadedImageUrls.has(fastUrl)) {
      void preloadImage(fastUrl, highPriority);
    }
  }
}

/**
 * Warms a larger batch of URLs with bounded concurrency so browsing, scrolling,
 * and color switching stay instantaneous without saturating mobile connections.
 */
export function preloadImagesQueued(
  urls: (string | undefined | null)[],
  concurrency = 10
): () => void {
  let cancelled = false;
  const unique = Array.from(
    new Set(
      urls
        .map((u) => (u ? toFastMediaUrl(u) : ''))
        .filter((u): u is string => Boolean(u) && !loadedImageUrls.has(u))
    )
  );
  if (unique.length === 0) return () => {};

  let cursor = 0;
  const worker = async () => {
    while (!cancelled && cursor < unique.length) {
      const nextUrl = unique[cursor++];
      await preloadImage(nextUrl);
    }
  };

  const workerCount = Math.min(concurrency, unique.length);
  for (let i = 0; i < workerCount; i++) {
    void worker();
  }

  return () => {
    cancelled = true;
  };
}
