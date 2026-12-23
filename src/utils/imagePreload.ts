const loadedImageUrls = new Set<string>();
const pendingImageLoads = new Map<string, Promise<void>>();

/**
 * Preloads and decodes a single image URL once, keeping a dedupe set so
 * catalog photos and variant finishes render instantaneously without flicker.
 */
export function preloadImage(
  src?: string | null,
  highPriority = false
): Promise<void> {
  if (!src || typeof window === 'undefined') return Promise.resolve();
  if (loadedImageUrls.has(src)) return Promise.resolve();

  const existing = pendingImageLoads.get(src);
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
      loadedImageUrls.add(src);
      pendingImageLoads.delete(src);
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(markDone).catch(markDone);
      } else {
        markDone();
      }
    };
    img.onerror = () => {
      pendingImageLoads.delete(src);
      resolve();
    };
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      markDone();
    }
  });

  pendingImageLoads.set(src, promise);
  return promise;
}

export function isImagePreloaded(src?: string | null): boolean {
  return Boolean(src && loadedImageUrls.has(src));
}

/**
 * Preloads an array of image URLs cleanly without duplicates.
 */
export function preloadImages(
  urls: (string | undefined | null)[],
  highPriority = false
): void {
  for (const url of urls) {
    if (url && !loadedImageUrls.has(url)) {
      void preloadImage(url, highPriority);
    }
  }
}

/**
 * Warms a larger batch of URLs with bounded concurrency so browsing & scrolling
 * stay instant without saturating mobile connections.
 */
export function preloadImagesQueued(
  urls: (string | undefined | null)[],
  concurrency = 6
): () => void {
  let cancelled = false;
  const unique = Array.from(
    new Set(
      urls.filter(
        (u): u is string => Boolean(u) && !loadedImageUrls.has(u as string)
      )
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
