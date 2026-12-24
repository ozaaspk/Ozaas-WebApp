import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { Check, Eye, Heart, Plus, Star } from 'lucide-react';
import { buildCartVariantKey, resolveVariantImage, useStore } from '../context/StoreContext';
import { Product, ProductSelection } from '../types/store';
import { ProductVisual } from './ProductVisual';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { trackClick, trackProductImpression } from '../utils/analytics';
import { formatPkrNoBreak } from '../utils/formatters';
import { isDarkSwatch, isLightSwatch, preloadImages } from '../utils/imagePreload';

function formatMobileSizeLabel(label: string): string {
  const normalized = label.trim();
  if (normalized === 'Small') return 'S';
  if (normalized === 'Medium') return 'M';
  if (normalized === 'Large') return 'L';
  if (/^3\s*Pcs\s*Set/i.test(normalized)) return '3 Pcs';
  if (/^\d+\s*Pcs\s*Set$/i.test(normalized)) {
    return normalized.replace(/\s*Set$/i, '');
  }
  return normalized;
}

function isDuplicateColorPrefix(
  modelCode: string | undefined,
  series: string | undefined,
  title: string,
  colorName: string
): boolean {
  if (!modelCode || !modelCode.trim()) return false;
  const codeNorm = modelCode.toLowerCase().replace(/[^a-z0-9]/g, '');
  const combined = `${series || ''} ${title} ${colorName}`.toLowerCase();
  const combinedNorm = combined.replace(/[^a-z0-9]/g, '');
  if (combinedNorm.includes(codeNorm)) return true;

  const isTokenCovered = (tok: string): boolean => {
    if (combinedNorm.includes(tok)) return true;
    if (tok === 'hp3' && /3[\s-]*pcs|hotpot\s*set/i.test(combined)) return true;
    if (tok === 'white' && /ivory|pearl|cream/i.test(colorName)) return true;
    return false;
  };

  const splitWords = modelCode
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[\s\-_/]+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter(Boolean);

  if (splitWords.length === 0) return false;
  if (splitWords.every(isTokenCovered)) return true;

  // Catch partial model-code prefixes whose main model token is already shown above (e.g. T201 in "T201 PRIME")
  return splitWords.some((tok) => tok.length >= 3 && isTokenCovered(tok));
}

// Single shared IntersectionObserver for all ProductCard impressions
const impressionHandlers = new WeakMap<Element, () => void>();
let sharedImpressionObserver: IntersectionObserver | null = null;

function observeCardImpression(el: Element, cb: () => void): () => void {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    cb();
    return () => {};
  }
  if (!sharedImpressionObserver) {
    sharedImpressionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const handler = impressionHandlers.get(entry.target);
            if (handler) {
              impressionHandlers.delete(entry.target);
              sharedImpressionObserver?.unobserve(entry.target);
              handler();
            }
          }
        }
      },
      { threshold: 0.2 }
    );
  }
  impressionHandlers.set(el, cb);
  sharedImpressionObserver.observe(el);
  return () => {
    impressionHandlers.delete(el);
    sharedImpressionObserver?.unobserve(el);
  };
}

// Single shared near-viewport observer so mobile taps ALWAYS find sibling color images pre-cached
const preloadHandlers = new WeakMap<Element, () => void>();
let sharedPreloadObserver: IntersectionObserver | null = null;

function observeCardPreload(el: Element, cb: () => void): () => void {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    cb();
    return () => {};
  }
  if (!sharedPreloadObserver) {
    sharedPreloadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const handler = preloadHandlers.get(entry.target);
            if (handler) {
              preloadHandlers.delete(entry.target);
              sharedPreloadObserver?.unobserve(entry.target);
              handler();
            }
          }
        }
      },
      { rootMargin: '650px 0px', threshold: 0 }
    );
  }
  preloadHandlers.set(el, cb);
  sharedPreloadObserver.observe(el);
  return () => {
    preloadHandlers.delete(el);
    sharedPreloadObserver?.unobserve(el);
  };
}

// Single shared bidirectional IntersectionObserver for slow one-by-one scroll reveal (both scroll down & scroll up)
let sharedRevealObserver: IntersectionObserver | null = null;
let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
let scrollDirection: 'down' | 'up' = 'down';
let scrollListenerAttached = false;
let pendingRevealBatch: { el: HTMLElement; rectTop: number; rectLeft: number }[] = [];
let revealFlushTimer: number | null = null;
const REVEAL_STAGGER_MS = 160;
const REVEAL_MAX_DELAY_MS = 960;

function ensureScrollDirectionTracker() {
  if (scrollListenerAttached || typeof window === 'undefined') return;
  scrollListenerAttached = true;
  lastScrollY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (y > lastScrollY + 2) {
        scrollDirection = 'down';
      } else if (y < lastScrollY - 2) {
        scrollDirection = 'up';
      }
      lastScrollY = y;
    },
    { passive: true }
  );
}

function flushRevealBatch() {
  revealFlushTimer = null;
  if (pendingRevealBatch.length === 0) return;

  const batch = pendingRevealBatch;
  pendingRevealBatch = [];

  // Order cards one-by-one in reading order along the active scroll direction
  batch.sort((a, b) => {
    const rowDiff = a.rectTop - b.rectTop;
    if (Math.abs(rowDiff) > 28) {
      return scrollDirection === 'up' ? -rowDiff : rowDiff;
    }
    return a.rectLeft - b.rectLeft;
  });

  batch.forEach((item, idx) => {
    const delayMs = Math.min(idx * REVEAL_STAGGER_MS, REVEAL_MAX_DELAY_MS);
    item.el.style.setProperty('--ozaas-reveal-delay', `${delayMs}ms`);
    item.el.classList.add('is-visible');
  });
}

function observeCardReveal(el: HTMLElement): () => void {
  if (
    typeof window === 'undefined' ||
    typeof IntersectionObserver === 'undefined' ||
    (window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  ) {
    el.classList.add('is-visible');
    return () => {};
  }

  ensureScrollDirectionTracker();

  if (!sharedRevealObserver) {
    sharedRevealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            if (!target.classList.contains('is-visible')) {
              const alreadyQueued = pendingRevealBatch.some((p) => p.el === target);
              if (!alreadyQueued) {
                pendingRevealBatch.push({
                  el: target,
                  rectTop: entry.boundingClientRect.top,
                  rectLeft: entry.boundingClientRect.left,
                });
              }
            }
          } else {
            // Reset cleanly when leaving viewport so scrolling back replays the slow fade-out -> fade-in animation
            pendingRevealBatch = pendingRevealBatch.filter((p) => p.el !== target);
            target.style.setProperty('--ozaas-reveal-delay', '0ms');
            target.classList.remove('is-visible');
          }
        }

        if (pendingRevealBatch.length > 0 && revealFlushTimer === null) {
          revealFlushTimer = window.setTimeout(flushRevealBatch, 32);
        }
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -12px 0px',
      }
    );
  }

  sharedRevealObserver.observe(el);
  return () => {
    pendingRevealBatch = pendingRevealBatch.filter((p) => p.el !== el);
    sharedRevealObserver?.unobserve(el);
  };
}

interface ProductCardProps {
  product: Product;
  index?: number;
  onQuickView: (product: Product) => void;
  onAddToCart: (
    product: Product,
    sourceEl?: HTMLElement | null,
    selection?: ProductSelection
  ) => void;
}

export const ProductCard: React.FC<ProductCardProps> = memo(
  ({ product, index = 0, onQuickView, onAddToCart }) => {
    const {
      isInCart,
      getCartQuantity,
      isInWishlist,
      toggleWishlist,
      getProductReviewStats,
    } = useStore();
    const { avgRating, count: reviewCount } = getProductReviewStats(product.id);
    const revealRef = useRef<HTMLDivElement | null>(null);
    const cardRef = useRef<HTMLElement | null>(null);
    const imgWrapRef = useRef<HTMLDivElement | null>(null);
    const preloadedRef = useRef(false);
    const [btnBounceKey, setBtnBounceKey] = useState(0);
    const [colorIdx, setColorIdx] = useState(0);
    const [dropSplashKey, setDropSplashKey] = useState(0);
    const [sizeIdx, setSizeIdx] = useState(0);

    useEffect(() => {
      setColorIdx(0);
      setSizeIdx(0);
      setDropSplashKey(0);
      preloadedRef.current = false;
    }, [product.id]);

    const warmVariantImages = useCallback(() => {
      if (preloadedRef.current) return;
      preloadedRef.current = true;
      const urls: (string | undefined)[] = [product.image];
      product.colors?.forEach((c) => urls.push(c.image));
      product.sizes?.forEach((s) => {
        if (s.image) urls.push(s.image);
        if (s.colorImages) {
          Object.values(s.colorImages).forEach((u) => urls.push(u));
        }
      });
      preloadImages(urls);
    }, [product]);

    useEffect(() => {
      const el = cardRef.current;
      if (!el) {
        trackProductImpression(product);
        warmVariantImages();
        return;
      }
      const stopImpression = observeCardImpression(el, () =>
        trackProductImpression(product)
      );
      const stopPreload = observeCardPreload(el, warmVariantImages);
      return () => {
        stopImpression();
        stopPreload();
      };
    }, [product, warmVariantImages]);

    useEffect(() => {
      const el = revealRef.current;
      if (!el) return;
      return observeCardReveal(el);
    }, []);

    const colors = product.colors;
    const sizes = product.sizes;
    const activeColor = colors?.[colorIdx];
    const activeSize = sizes?.[sizeIdx];

    const displayImage = resolveVariantImage(product, activeColor, activeSize);
    const displayPrice = activeSize?.pricePkr ?? product.pricePkr;
    const displayCompare = activeSize?.comparePricePkr ?? product.comparePricePkr;

    const currentSelection: ProductSelection = {
      selectedColor: activeColor?.name,
      selectedModelCode: activeColor?.modelCode,
      selectedSize: activeSize?.label,
      unitPricePkr: displayPrice,
      selectedImage: displayImage,
    };

    const variantKey =
      colors?.length || sizes?.length
        ? buildCartVariantKey(product.id, currentSelection)
        : undefined;

    const isOutOfStock = product.stockStatus === 'Out of Stock';
    const added = isInCart(product.id, variantKey);
    const qtyInCart = getCartQuantity(product.id, variantKey);
    const wishlisted = isInWishlist(product.id);

    const handleAdd = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isOutOfStock) return;
      setBtnBounceKey((k) => k + 1);
      onAddToCart(product, imgWrapRef.current, currentSelection);
    };

    const handleOpenDetail = () => {
      warmVariantImages();
      trackClick('product_card', { product });
      onQuickView(product);
    };

    const discountPct =
      displayCompare && displayCompare > displayPrice
        ? Math.round(((displayCompare - displayPrice) / displayCompare) * 100)
        : 0;

    const maxSwatches = 7;
    const visibleColors = colors ? colors.slice(0, maxSwatches) : [];
    const overflowColorsCount =
      colors && colors.length > maxSwatches ? colors.length - maxSwatches : 0;

    const isThermex = product.brand === 'Thermex';
    const hideDuplicateCodeOnMobile = activeColor
      ? isDuplicateColorPrefix(
          activeColor.modelCode,
          product.series,
          product.title,
          activeColor.name
        )
      : false;

    const effectiveTitleLen =
      reviewCount > 0
        ? Math.ceil(product.title.length * 1.4)
        : product.title.length;
    const mobileTitleSizeClass =
      effectiveTitleLen <= 20
        ? 'text-[10.5px] sm:text-[14.5px]'
        : effectiveTitleLen <= 26
        ? 'text-[9.5px] tracking-tight sm:tracking-normal sm:text-[14.5px]'
        : effectiveTitleLen <= 32
        ? 'text-[8.5px] tracking-tighter sm:tracking-normal sm:text-[14.5px]'
        : effectiveTitleLen <= 37
        ? 'text-[7.75px] tracking-tighter sm:tracking-normal sm:text-[14.5px]'
        : effectiveTitleLen <= 43
        ? 'text-[7px] tracking-tighter sm:tracking-normal sm:text-[14.5px]'
        : 'text-[6.5px] tracking-tighter sm:tracking-normal sm:text-[14.5px]';

    return (
      <div
        ref={revealRef}
        className="ozaas-card-reveal h-full"
      >
        <article
          ref={cardRef}
          onClick={handleOpenDetail}
          onMouseEnter={warmVariantImages}
          onTouchStart={warmVariantImages}
          onFocus={warmVariantImages}
          className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-white/10 bg-white dark:bg-[#0D2728] shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:shadow-md dark:hover:border-white/20"
        >
        {/* Crisp Studio Photo Pedestal */}
        <div
          ref={imgWrapRef}
          className="relative aspect-[5/4] sm:aspect-[4/3] w-full overflow-hidden bg-[#FAF9F6] dark:bg-[#F5F2EB] border-b border-gray-100 dark:border-white/10"
        >
          {activeColor?.hex && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07] transition-colors duration-300"
              style={{
                background: `radial-gradient(circle at 50% 60%, ${activeColor.hex}, transparent 72%)`,
              }}
            />
          )}
          <div className="h-full w-full transition-transform duration-200 ease-out group-hover:scale-105">
            <ProductVisual
              image={displayImage}
              title={product.title}
              fit="contain"
              priority={index < 8}
              animateTransition
            />
          </div>

          {isOutOfStock ? (
            <span className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 rounded-lg bg-[#112425]/85 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-white">
              Out of Stock
            </span>
          ) : discountPct > 0 ? (
            <span className="font-mono-num absolute top-2 left-2 sm:top-3 sm:left-3 z-10 rounded-lg bg-[#0F3D3E]/92 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-white">
              -<AnimatedNumber value={discountPct} suffix="%" durationMs={1600} />
            </span>
          ) : null}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const saved = toggleWishlist(product, currentSelection);
              trackClick(saved ? 'wishlist_add' : 'wishlist_remove', { product });
            }}
            aria-label={
              wishlisted
                ? `Remove ${product.title} from wishlist`
                : `Save ${product.title} to wishlist`
            }
            aria-pressed={wishlisted}
            className={`absolute top-2 right-2 sm:top-3 sm:right-3 z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border shadow-sm transition-all duration-150 active:scale-90 ${
              wishlisted
                ? 'border-[#E05A36]/40 bg-[#E05A36] text-white'
                : 'border-gray-200/85 bg-white/92 text-[#112425]/75 hover:text-[#E05A36] hover:bg-white'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${wishlisted ? 'fill-current' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenDetail();
            }}
            aria-label={`Quick view ${product.title}`}
            title="Quick View"
            className="flex absolute left-2 bottom-2 sm:left-3 sm:bottom-3 z-10 h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-white/92 text-[#0F3D3E] shadow-sm border border-gray-200/80 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-all duration-150 active:scale-90"
          >
            <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>

        {/* Product Metadata & Interactive Variants */}
        <div className="flex flex-1 flex-col p-2 sm:p-4">
          <div className="flex-1">
            {/* Single-line Brand / Series + IN STOCK header (Desktop & Mobile) */}
            <div className="flex items-center justify-between gap-1 flex-nowrap whitespace-nowrap text-[7px] min-[390px]:text-[7.75px] sm:text-[9.5px] xl:text-[10px] font-medium uppercase tracking-tighter sm:tracking-normal leading-none text-gray-500 dark:text-[#FAF9F6]/60">
              <div className="flex items-center gap-1 flex-nowrap min-w-0">
                {isThermex ? (
                  <>
                    <span className="font-bold text-[#2C4D9E] dark:text-[#93C5FD] shrink-0">
                      Thermex
                    </span>
                    {product.series && (
                      <>
                        <span aria-hidden="true" className="shrink-0">
                          ·
                        </span>
                        <span className="shrink-0">{product.series}</span>
                      </>
                    )}
                  </>
                ) : (
                  <span className="shrink-0">{product.category}</span>
                )}
              </div>
              <span
                className={`shrink-0 font-semibold ${
                  isOutOfStock
                    ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                    : 'text-[#0F3D3E] dark:text-[#5EEAD4]'
                }`}
              >
                {product.stockStatus}
              </span>
            </div>

            {/* Single-Line Product Title + Right-Aligned Inline Rating */}
            <div className="mt-1 flex items-center justify-between gap-1">
              <h3
                className={`min-w-0 flex-1 whitespace-nowrap sm:whitespace-normal font-semibold leading-tight sm:leading-snug text-[#112425] dark:text-[#FAF9F6] ${mobileTitleSizeClass}`}
              >
                {product.title}
              </h3>
              {reviewCount > 0 && (
                <span
                  aria-label={`Rated ${avgRating.toFixed(1)} out of 5 from ${reviewCount} reviews`}
                  className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[8.25px] sm:text-[11px] font-semibold text-[#112425]/85 dark:text-[#FAF9F6]/85"
                >
                  <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 fill-[#F59E0B] text-[#F59E0B]" />
                  <span className="font-mono-num">{avgRating.toFixed(1)}</span>
                  <span className="text-gray-400 dark:text-[#FAF9F6]/50 font-normal">
                    ({reviewCount})
                  </span>
                </span>
              )}
            </div>

            {/* Color Swatches + Inline Opposite Size Buttons (Desktop & Mobile) */}
            {(colors && colors.length > 0) || (sizes && sizes.length > 0) ? (
              <div className="mt-1 sm:mt-2 space-y-0.5 sm:space-y-1">
                <div className="flex items-center justify-between gap-1 sm:gap-1.5">
                  {colors && colors.length > 0 ? (
                    <div
                      className={`no-scrollbar flex items-center flex-nowrap gap-0.5 sm:gap-1 px-1 py-0.5 -mx-1 overflow-x-auto md:overflow-visible ${
                        colors.length <= 4 ? 'shrink-0' : 'min-w-0'
                      }`}
                    >
                      {visibleColors.map((col, idx) => {
                        const selected = idx === colorIdx;
                        return (
                          <div
                            key={`${col.modelCode || col.name}-${idx}`}
                            className="relative flex shrink-0 items-center justify-center p-[1.5px] sm:p-[2px]"
                          >
                            {selected && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#E05A36] dark:ring-[#F59E0B] bg-[#E05A36]/15 dark:bg-[#F59E0B]/20 shadow-xs transition-transform duration-200"
                              />
                            )}
                            {selected && dropSplashKey > 0 && (
                              <span
                                key={`splash-${dropSplashKey}`}
                                aria-hidden="true"
                                className="ozaas-drop-splash pointer-events-none absolute inset-0 rounded-full"
                                style={{ backgroundColor: col.hex }}
                              />
                            )}
                            <button
                              key={
                                selected && dropSplashKey > 0
                                  ? `pop-${dropSplashKey}`
                                  : undefined
                              }
                              type="button"
                              title={
                                col.modelCode
                                  ? `${col.modelCode} — ${col.name}`
                                  : col.name
                              }
                              aria-label={`Select color ${col.name}`}
                              aria-pressed={selected}
                              onClick={(e) => {
                                e.stopPropagation();
                                warmVariantImages();
                                if (idx !== colorIdx) {
                                  setDropSplashKey((k) => k + 1);
                                }
                                setColorIdx(idx);
                              }}
                              className={`relative z-10 h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-full border transition-transform duration-150 active:scale-75 ${
                                selected
                                  ? `${
                                      isLightSwatch(col.hex)
                                        ? 'border-gray-500 dark:border-white/90'
                                        : isDarkSwatch(col.hex)
                                        ? 'border-black/80 dark:border-white/85'
                                        : 'border-black/45 dark:border-white/80'
                                    } scale-105`
                                  : `${
                                      isLightSwatch(col.hex)
                                        ? 'border-gray-400/95 dark:border-white/50'
                                        : isDarkSwatch(col.hex)
                                        ? 'border-black/50 dark:border-white/50'
                                        : 'border-black/20 dark:border-white/25'
                                    } hover:scale-110`
                              } ${
                                selected && dropSplashKey > 0
                                  ? 'ozaas-swatch-pop'
                                  : ''
                              }`}
                              style={{ backgroundColor: col.hex }}
                            />
                          </div>
                        );
                      })}
                      {overflowColorsCount > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDetail();
                          }}
                          className="shrink-0 whitespace-nowrap text-[9.5px] font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline pl-0.5"
                        >
                          +<AnimatedNumber value={overflowColorsCount} durationMs={1400} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <span aria-hidden="true" className="shrink-0" />
                  )}

                  {sizes && sizes.length > 0 && (
                    <LayoutGroup id={`card-size-${product.id}`}>
                      <div
                        className={`${
                          sizes.length === 1 ? 'shrink-0' : 'min-w-0 flex-1'
                        } flex flex-wrap items-center ${
                          colors && colors.length > 0 ? 'justify-end' : 'justify-start'
                        } gap-0.5 sm:gap-1`}
                      >
                        {sizes.map((sz, idx) => {
                          const selected = idx === sizeIdx;
                          const mobileLabel = formatMobileSizeLabel(sz.label);
                          return (
                            <motion.button
                              key={sz.label}
                              type="button"
                              aria-label={`Select size ${sz.label}`}
                              whileTap={{ scale: 0.94 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSizeIdx(idx);
                              }}
                              className={`relative overflow-hidden min-h-[18px] sm:min-h-[22px] min-w-[18px] sm:min-w-0 inline-flex items-center justify-center rounded-md px-1 sm:px-1.5 py-0.5 text-[7.5px] min-[390px]:text-[8px] sm:text-[9px] font-semibold leading-none whitespace-nowrap transition-colors duration-300 ${
                                selected
                                  ? 'text-white dark:text-[#071A1B]'
                                  : 'border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B]/70 text-gray-700 dark:text-[#FAF9F6]/85 hover:border-[#0F3D3E]/40'
                              }`}
                            >
                              {selected && (
                                <motion.span
                                  layoutId={`card-size-pill-${product.id}`}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 175,
                                    damping: 24,
                                    mass: 1.05,
                                  }}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-md bg-[#0F3D3E] dark:bg-[#5EEAD4] shadow-xs"
                                />
                              )}
                              <span className="relative z-10 sm:hidden">
                                {mobileLabel}
                              </span>
                              <span className="relative z-10 hidden sm:inline">
                                {sz.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </LayoutGroup>
                  )}
                </div>

                {activeColor ? (
                  <p
                    key={`${activeColor.modelCode || ''}-${activeColor.name}`}
                    className="ozaas-label-fade text-[8.75px] sm:text-[11px] leading-tight sm:leading-snug text-gray-500 dark:text-[#FAF9F6]/65 break-words"
                  >
                    {activeColor.modelCode && (
                      <span
                        className={
                          hideDuplicateCodeOnMobile ? 'hidden sm:inline' : ''
                        }
                      >
                        {activeColor.modelCode} ·{' '}
                      </span>
                    )}
                    {activeColor.name}
                  </p>
                ) : (
                  product.capacityOrSpec && (
                    <p className="text-[8.75px] sm:text-xs leading-tight sm:leading-snug text-gray-500 dark:text-[#FAF9F6]/60 break-words">
                      {product.capacityOrSpec}
                    </p>
                  )
                )}
              </div>
            ) : (
              product.capacityOrSpec && (
                <p className="mt-1 text-[8.75px] sm:text-xs leading-tight sm:leading-snug text-gray-500 dark:text-[#FAF9F6]/60 break-words">
                  {product.capacityOrSpec}
                </p>
              )
            )}
          </div>

          {/* Bottom-Pinned Price + Desktop Inline / Mobile Full-Width CTA */}
          <div className="mt-auto pt-1.5 sm:pt-2.5 flex flex-col">
            <div className="pt-1.5 sm:pt-2.5 border-t border-gray-100 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-x-2 sm:gap-x-2.5 xl:gap-x-3 gap-y-0.5 flex-wrap">
                    <span className="font-mono-num text-[13px] sm:text-[15px] font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                      <AnimatedPrice amount={displayPrice} durationMs={1750} />
                    </span>
                    {displayCompare && displayCompare > displayPrice && (
                      <span className="font-mono-num text-[10px] sm:text-xs font-medium text-gray-500/90 dark:text-[#FAF9F6]/55 line-through decoration-[#DC2626]/75 dark:decoration-[#FCA5A5]/75 decoration-[1.5px] whitespace-nowrap">
                        {formatPkrNoBreak(displayCompare)}
                      </span>
                    )}
                  </div>
                  {displayCompare && displayCompare > displayPrice && (
                    <p className="font-mono-num mt-0.5 text-[9.5px] sm:text-[11px] font-semibold text-[#15803D] dark:text-[#4ADE80] whitespace-nowrap">
                      Save {formatPkrNoBreak(displayCompare - displayPrice)}
                    </p>
                  )}
                </div>

                {/* Desktop-Only Inline Add to Cart Button aligned right across from Price */}
                <button
                  key={`btn-desktop-${btnBounceKey}`}
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAdd}
                  className={`hidden md:inline-flex shrink-0 min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150 active:scale-90 whitespace-nowrap ${
                    btnBounceKey > 0 ? 'ozaas-btn-bounce' : ''
                  } ${
                    isOutOfStock
                      ? 'cursor-not-allowed bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-white/40'
                      : added
                      ? 'bg-[#15803D] text-white shadow-sm'
                      : 'bg-terracotta-cta text-white shadow-sm hover:brightness-105'
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {qtyInCart > 1 ? (
                          <>
                            Added (<AnimatedNumber value={qtyInCart} durationMs={1250} />)
                          </>
                        ) : (
                          'Added'
                        )}
                      </span>
                    </>
                  ) : isOutOfStock ? (
                    <span>Sold Out</span>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>
              </div>

              {/* Mobile-Only Bottom Add to Cart Button */}
              <button
                key={`btn-mobile-${btnBounceKey}`}
                type="button"
                disabled={isOutOfStock}
                onClick={handleAdd}
                className={`mt-1.5 min-h-[34px] w-full flex md:hidden items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition-all duration-150 active:scale-90 whitespace-nowrap ${
                  btnBounceKey > 0 ? 'ozaas-btn-bounce' : ''
                } ${
                  isOutOfStock
                    ? 'cursor-not-allowed bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-white/40'
                    : added
                    ? 'bg-[#15803D] text-white shadow-sm'
                    : 'bg-terracotta-cta text-white shadow-sm hover:brightness-105'
                }`}
              >
                {added ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {qtyInCart > 1 ? (
                        <>
                          Added (<AnimatedNumber value={qtyInCart} durationMs={1250} />)
                        </>
                      ) : (
                        'Added'
                      )}
                    </span>
                  </>
                ) : isOutOfStock ? (
                  <span>Sold Out</span>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </article>
      </div>
    );
  }
);
ProductCard.displayName = 'ProductCard';
