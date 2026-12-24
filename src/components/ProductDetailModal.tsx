import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  Camera,
  Check,
  CheckCircle2,
  Heart,
  MessageSquarePlus,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { buildCartVariantKey, resolveVariantImage, useStore } from '../context/StoreContext';
import { Product, ProductSelection } from '../types/store';
import { ProductVisual } from './ProductVisual';
import { SizeGuideModal } from './SizeGuideModal';
import { ThermexLogo } from './ThermexLogo';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { ReviewComposerModal } from './ReviewComposerModal';
import { WhatsAppIcon } from './WhatsAppIcon';
import { trackClick, trackProductView, trackWhatsAppLead } from '../utils/analytics';
import { buildWhatsAppShareUrl, buildWhatsAppUrl, formatPkr, formatPkrNoBreak } from '../utils/formatters';
import { isDarkSwatch, isLightSwatch, preloadImages } from '../utils/imagePreload';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    sourceEl?: HTMLElement | null,
    selection?: ProductSelection
  ) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const { isInCart, isInWishlist, toggleWishlist, getProductReviewStats } =
    useStore();
  const [quantity, setQuantity] = useState(1);
  const [colorIdx, setColorIdx] = useState(0);
  const [dropSplashKey, setDropSplashKey] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [btnBounceKey, setBtnBounceKey] = useState(0);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [zoomedReviewPhoto, setZoomedReviewPhoto] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'photos'>('all');
  const photoRef = useRef<HTMLDivElement | null>(null);
  const reviewsSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuantity(1);
    setColorIdx(0);
    setDropSplashKey(0);
    setSizeIdx(0);
    setReviewFilter('all');
    if (product) {
      trackProductView(product, product.sizes?.[0]?.pricePkr ?? product.pricePkr);
      const urls: (string | undefined)[] = [product.image];
      product.colors?.forEach((c) => urls.push(c.image));
      product.sizes?.forEach((s) => {
        if (s.image) urls.push(s.image);
        if (s.colorImages) {
          Object.values(s.colorImages).forEach((u) => urls.push(u));
        }
      });
      preloadImages(urls, true);
    }
  }, [product]);

  if (!product) return null;

  const colors = product.colors;
  const sizes = product.sizes;
  const activeColor = colors?.[colorIdx];
  const activeSize = sizes?.[sizeIdx];

  const unitPrice = activeSize?.pricePkr ?? product.pricePkr;
  const comparePrice = activeSize?.comparePricePkr ?? product.comparePricePkr;
  const displayImage = resolveVariantImage(product, activeColor, activeSize);

  const currentSelection: ProductSelection = {
    selectedColor: activeColor?.name,
    selectedModelCode: activeColor?.modelCode,
    selectedSize: activeSize?.label,
    unitPricePkr: unitPrice,
    selectedImage: displayImage,
  };

  const variantKey =
    colors?.length || sizes?.length
      ? buildCartVariantKey(product.id, currentSelection)
      : undefined;

  const isOutOfStock = product.stockStatus === 'Out of Stock';
  const alreadyAdded = isInCart(product.id, variantKey);
  const wishlisted = isInWishlist(product.id);
  const {
    avgRating,
    count: reviewCount,
    productReviews,
  } = getProductReviewStats(product.id);
  const totalPkr = unitPrice * quantity;
  const savingsPkr = comparePrice && comparePrice > unitPrice ? comparePrice - unitPrice : 0;
  const discountPct =
    comparePrice && comparePrice > unitPrice
      ? Math.round((savingsPkr / comparePrice) * 100)
      : 0;

  const handleAdd = () => {
    if (isOutOfStock) return;
    setBtnBounceKey((k) => k + 1);
    onAddToCart(product, quantity, photoRef.current, currentSelection);
  };

  const selectedVariantText = [
    activeColor
      ? activeColor.modelCode
        ? `${activeColor.modelCode} (${activeColor.name})`
        : activeColor.name
      : '',
    activeSize?.label || '',
  ]
    .filter(Boolean)
    .join(' · ');

  const whatsappMessage = `Assalam-o-Alaikum OZAAS! I want to order:\n• Product: ${product.title}${
    selectedVariantText ? `\n• Option: ${selectedVariantText}` : ''
  }\n• Quantity: ${quantity}\n• Price: ${formatPkr(totalPkr)}\nPlease confirm delivery availability for my city / country.`;

  const productShareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?product=${encodeURIComponent(product.id)}`
      : `https://ozaaspk.com/?product=${encodeURIComponent(product.id)}`;

  const whatsappShareMessage = `Check out *${product.title}* on OZAAS${
    selectedVariantText ? ` (${selectedVariantText})` : ''
  } — ${formatPkr(unitPrice)}!\n${productShareUrl}`;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/55 backdrop-blur-sm"
        />

        <motion.div
          initial={{ y: '100%', opacity: 0.7 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          role="dialog"
          aria-modal="true"
          aria-label={product.title}
          className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl sm:rounded-3xl"
        >
          <div className="sm:hidden flex justify-center pt-3 pb-1">
            <span className="h-1.5 w-10 rounded-full bg-gray-300 dark:bg-white/25" />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 dark:bg-[#071A1B]/90 text-[#112425] dark:text-[#FAF9F6] shadow-sm border border-gray-200 dark:border-white/15 hover:bg-gray-50 dark:hover:bg-[#133638]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="grid grid-cols-1 overflow-y-auto md:grid-cols-2">
            {/* Clean Studio Photo Pedestal with Smooth Color Crossfade */}
            <div
              ref={photoRef}
              className="relative flex aspect-[4/3] md:aspect-auto md:min-h-[420px] items-center justify-center bg-[#FAF9F6] dark:bg-[#F5F2EB] p-5 sm:p-7 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/10 overflow-hidden"
            >
              {activeColor?.hex && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.09] transition-colors duration-300"
                  style={{
                    background: `radial-gradient(circle at 50% 55%, ${activeColor.hex}, transparent 70%)`,
                  }}
                />
              )}
              <div className="relative h-full w-full overflow-hidden rounded-2xl">
                <ProductVisual
                  image={displayImage}
                  title={product.title}
                  fit="contain"
                  priority
                  animateTransition
                />
              </div>
              {activeColor?.modelCode && (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={`${activeColor.modelCode}-${activeColor.name}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="font-mono-num absolute bottom-3 left-3 z-10 rounded-lg bg-[#112425]/85 px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    {activeColor.modelCode}
                    {activeColor.note ? ` · ${activeColor.note}` : ''}
                  </motion.span>
                </AnimatePresence>
              )}
            </div>

            {/* Purchase Module */}
            <div className="flex flex-col justify-between p-5 sm:p-7">
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
                    <span>{product.category}</span>
                    {product.series && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{product.series}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        isOutOfStock
                          ? 'text-[#DC2626] dark:text-[#FCA5A5]'
                          : 'text-[#15803D] dark:text-[#4ADE80]'
                      }
                    >
                      {product.stockStatus}
                    </span>
                  </p>
                  {product.brand === 'Thermex' && (
                    <span className="text-[#112425] dark:text-[#FAF9F6]">
                      <ThermexLogo variant="badge" />
                    </span>
                  )}
                </div>

                <h2 className="font-display mt-2 text-lg sm:text-2xl font-bold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
                  {product.title}
                </h2>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      reviewsSectionRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start',
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] hover:underline"
                  >
                    <Star className="h-3.5 w-3.5 shrink-0 fill-[#F59E0B] text-[#F59E0B]" />
                    <span className="font-mono-num">
                      {reviewCount > 0 ? `${avgRating.toFixed(1)} / 5.0` : 'Rate this product'}
                    </span>
                    <span className="text-gray-500 dark:text-[#FAF9F6]/65 font-normal">
                      (
                      {reviewCount > 0
                        ? `${reviewCount} verified ${reviewCount === 1 ? 'review' : 'reviews'}`
                        : 'Be the first to review'}
                      )
                    </span>
                  </button>
                </div>

                {product.capacityOrSpec && (
                  <p className="mt-1.5 text-xs font-medium text-[#0F3D3E] dark:text-[#5EEAD4]">
                    {product.capacityOrSpec}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-baseline gap-x-4 sm:gap-x-5 gap-y-1">
                  <span className="font-mono-num text-2xl sm:text-[26px] font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                    <AnimatedPrice amount={unitPrice} durationMs={1750} />
                  </span>
                  {comparePrice && comparePrice > unitPrice && (
                    <span className="font-mono-num text-sm sm:text-base font-medium text-gray-500/90 dark:text-[#FAF9F6]/55 line-through decoration-[#DC2626]/75 dark:decoration-[#FCA5A5]/75 decoration-[1.5px] whitespace-nowrap">
                      {formatPkrNoBreak(comparePrice)}
                    </span>
                  )}
                  {savingsPkr > 0 && (
                    <span className="font-mono-num whitespace-nowrap text-xs sm:text-[13px] font-bold text-[#15803D] dark:text-[#4ADE80]">
                      Save {formatPkrNoBreak(savingsPkr)} ({discountPct}% OFF)
                    </span>
                  )}
                </div>

                {/* Color / Finish Variant Selector */}
                {colors && colors.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/10">
                    <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-gray-700 dark:text-[#FAF9F6]/85">
                        Color / Finish
                      </span>
                      <span className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] break-words">
                        {activeColor?.modelCode ? `${activeColor.modelCode} — ` : ''}
                        {activeColor?.name}
                      </span>
                    </div>
                    <LayoutGroup id={`modal-swatch-${product.id}`}>
                      <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {colors.map((col, idx) => {
                          const selected = idx === colorIdx;
                          return (
                            <motion.button
                              key={`${col.modelCode || col.name}-${col.name}-${idx}`}
                              type="button"
                              whileTap={{ scale: 0.94 }}
                              onClick={() => {
                                if (idx !== colorIdx) {
                                  setDropSplashKey((k) => k + 1);
                                }
                                setColorIdx(idx);
                              }}
                              className={`relative flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-medium transition-colors duration-200 ${
                                selected
                                  ? 'border-transparent text-[#112425] dark:text-white font-semibold'
                                  : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-gray-700 dark:text-[#FAF9F6]/80 hover:border-gray-300 dark:hover:border-white/30'
                              }`}
                            >
                              {selected && (
                                <motion.span
                                  layoutId={`modal-liquid-pill-${product.id}`}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 175,
                                    damping: 24,
                                    mass: 1.05,
                                  }}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl border-2 border-[#E05A36] dark:border-[#F59E0B] bg-[#E05A36]/10 dark:bg-[#F59E0B]/15 shadow-xs"
                                />
                              )}
                              <span className="relative z-10 flex items-center justify-center shrink-0">
                                {selected && dropSplashKey > 0 && (
                                  <motion.span
                                    key={`modal-splash-${dropSplashKey}`}
                                    aria-hidden="true"
                                    initial={{ scale: 0.65, opacity: 0.75 }}
                                    animate={{ scale: 2.1, opacity: 0 }}
                                    transition={{
                                      duration: 0.42,
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="pointer-events-none absolute inset-0 rounded-full"
                                    style={{ backgroundColor: col.hex }}
                                  />
                                )}
                                <motion.span
                                  animate={
                                    selected && dropSplashKey > 0
                                      ? { scale: [0.85, 1.35, 0.94, 1.1] }
                                      : { scale: selected ? 1.1 : 1 }
                                  }
                                  transition={{ duration: 0.4 }}
                                  className={`relative h-4 w-4 shrink-0 rounded-full border ${
                                    selected
                                      ? `${
                                          isLightSwatch(col.hex)
                                            ? 'border-gray-500 dark:border-white/90'
                                            : isDarkSwatch(col.hex)
                                            ? 'border-black/80 dark:border-white/85'
                                            : 'border-black/40 dark:border-white/75'
                                        } ring-2 ring-[#E05A36]/35 dark:ring-[#F59E0B]/35`
                                      : `${
                                          isLightSwatch(col.hex)
                                            ? 'border-gray-400/95 dark:border-white/55'
                                            : isDarkSwatch(col.hex)
                                            ? 'border-black/50 dark:border-white/50'
                                            : 'border-black/20 dark:border-white/30'
                                        }`
                                  }`}
                                  style={{ backgroundColor: col.hex }}
                                />
                              </span>
                              <span className="relative z-10 leading-snug break-words">{col.name}</span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </LayoutGroup>
                    {activeColor?.note && (
                      <p className="mt-1.5 text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                        {activeColor.note}
                      </p>
                    )}
                  </div>
                )}

                {/* Size / Capacity / Set Selector */}
                {sizes && sizes.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-gray-700 dark:text-[#FAF9F6]/85">
                        Size / Set Option
                      </span>
                      <div className="flex items-center gap-2">
                        {activeSize?.specDetail && (
                          <span className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                            {activeSize.specDetail}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsSizeGuideOpen(true)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0F3D3E]/25 dark:border-[#5EEAD4]/30 bg-[#FAF9F6] dark:bg-[#071A1B] px-2 py-0.5 text-[11px] font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:border-[#0F3D3E]"
                        >
                          <Ruler className="h-3 w-3" />
                          <span>Size Guide</span>
                        </button>
                      </div>
                    </div>
                    <LayoutGroup id={`modal-size-${product.id}`}>
                      <div
                        className={`mt-2 grid gap-2 ${
                          sizes.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                        }`}
                      >
                        {sizes.map((sz, idx) => {
                          const selected = idx === sizeIdx;
                          const spanFull =
                            sizes.length > 1 &&
                            sizes.length % 2 === 1 &&
                            idx === sizes.length - 1;
                          return (
                            <motion.button
                              key={sz.label}
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setSizeIdx(idx)}
                              className={`relative overflow-hidden min-h-[38px] flex flex-wrap items-center justify-center gap-x-1.5 text-center rounded-xl border px-2.5 py-1.5 text-xs font-semibold leading-tight transition-colors duration-300 ${
                                spanFull ? 'col-span-2' : ''
                              } ${
                                selected
                                  ? 'border-transparent text-white dark:text-[#071A1B]'
                                  : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6] hover:border-[#0F3D3E]/40'
                              }`}
                            >
                              {selected && (
                                <motion.span
                                  layoutId={`modal-size-pill-${product.id}`}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 175,
                                    damping: 24,
                                    mass: 1.05,
                                  }}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl bg-[#0F3D3E] dark:bg-[#5EEAD4]"
                                />
                              )}
                              <span className="relative z-10">{sz.label}</span>
                              {sizes.length > 1 && (
                                <span className="relative z-10 font-mono-num opacity-85 whitespace-nowrap">
                                  · <AnimatedPrice amount={sz.pricePkr} durationMs={1600} />
                                </span>
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    </LayoutGroup>
                  </div>
                )}

                <p className="mt-4 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80">
                  {product.description}
                </p>

                <div className="mt-5 space-y-2 border-t border-gray-100 dark:border-white/10 pt-4 text-xs text-gray-600 dark:text-[#FAF9F6]/75">
                  <div className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-[#0F3D3E] dark:text-[#5EEAD4] shrink-0" />
                    <span>Cash on Delivery Across Pakistan &amp; Worldwide Shipping</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                    <span>
                      {product.brand === 'Thermex'
                        ? <>
                            <AnimatedNumber value={100} suffix="%" durationMs={1600} /> Original Thermex™ Certified Quality
                          </>
                        : <>
                            <AnimatedNumber value={100} suffix="%" durationMs={1600} /> Original inspected quality
                          </>}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-gray-100 dark:border-white/10 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-[#FAF9F6]/85">
                    Quantity
                  </span>
                  <div className="flex items-center rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-11 w-11 items-center justify-center text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10 rounded-l-xl"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="font-mono-num min-w-[2.5rem] text-center text-sm font-bold text-[#112425] dark:text-[#FAF9F6]">
                      <AnimatedNumber value={quantity} durationMs={1400} />
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="flex h-11 w-11 items-center justify-center text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10 rounded-r-xl"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <motion.button
                    key={`modal-add-${btnBounceKey}`}
                    type="button"
                    disabled={isOutOfStock}
                    onClick={handleAdd}
                    initial={btnBounceKey > 0 ? { scale: 0.94, y: 2 } : false}
                    animate={
                      btnBounceKey > 0
                        ? { scale: [0.94, 1.03, 0.99, 1], y: [2, -2, 1, 0] }
                        : { scale: 1, y: 0 }
                    }
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    whileTap={isOutOfStock ? undefined : { scale: 0.97 }}
                    className={`min-h-[46px] sm:min-h-[48px] w-full flex items-center justify-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      isOutOfStock
                        ? 'bg-gray-100 dark:bg-white/10 text-gray-400 cursor-not-allowed'
                        : alreadyAdded
                        ? 'bg-emerald-luxury text-white shadow-sm border border-white/15 hover:opacity-95'
                        : 'bg-terracotta-cta text-white shadow-sm hover:brightness-105'
                    }`}
                  >
                    {alreadyAdded ? (
                      <>
                        <Check className="h-4 w-4 shrink-0" />
                        <span className="whitespace-nowrap">
                          Added to Cart · <AnimatedPrice amount={totalPkr} durationMs={1750} />
                        </span>
                      </>
                    ) : (
                      <span className="whitespace-nowrap">
                        Add to Cart · <AnimatedPrice amount={totalPkr} durationMs={1750} />
                      </span>
                    )}
                  </motion.button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={buildWhatsAppUrl(whatsappMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackWhatsAppLead({
                          product,
                          valuePkr: totalPkr,
                          label: product.title,
                        })
                      }
                      className="sm:col-span-2 min-h-[46px] sm:min-h-[48px] w-full flex flex-col items-center justify-center rounded-xl bg-whatsapp-cta px-4 py-2 text-white shadow-md ring-1 ring-[#16A34A]/30 transition hover:brightness-105 whitespace-nowrap"
                    >
                      <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold">
                        <WhatsAppIcon className="h-4 w-4" />
                        <span>Order via WhatsApp</span>
                      </span>
                      <span className="text-[10px] font-medium text-white/90">
                        Instant Pakistan Order &amp; COD Assistance
                      </span>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        const saved = toggleWishlist(product, currentSelection);
                        trackClick(saved ? 'wishlist_add' : 'wishlist_remove', {
                          product,
                        });
                      }}
                      aria-pressed={wishlisted}
                      className={`min-h-[42px] sm:min-h-[44px] w-full flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                        wishlisted
                          ? 'border-[#E05A36]/45 bg-[#E05A36]/12 text-[#E05A36] dark:border-[#F59E0B]/45 dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]'
                          : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6] hover:border-[#E05A36]/40'
                      }`}
                    >
                      <Heart className={`h-4 w-4 shrink-0 ${wishlisted ? 'fill-current' : ''}`} />
                      <span>{wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
                    </button>

                    <a
                      href={buildWhatsAppShareUrl(whatsappShareMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackClick('whatsapp_share', {
                          product,
                          label: product.title,
                        })
                      }
                      aria-label={`Share ${product.title} on WhatsApp`}
                      className="min-h-[42px] sm:min-h-[44px] w-full flex items-center justify-center gap-1.5 rounded-xl border border-[#25D366]/50 bg-[#25D366]/10 px-3 py-2 text-xs sm:text-sm font-semibold text-[#128C7E] dark:text-[#4ADE80] transition hover:bg-[#25D366]/20 whitespace-nowrap"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      <span>Share on WhatsApp</span>
                    </a>
                  </div>
                </div>

              </div>
            </div>

            {/* Full-Width Verified Customer Reviews & Ratings Section */}
            <div
              ref={reviewsSectionRef}
              className="md:col-span-2 border-t border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E05A36] dark:text-[#F59E0B]">
                    Customer Reviews &amp; Ratings
                  </p>
                  <h3 className="font-display mt-0.5 text-lg sm:text-xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Verified Buyer Ratings &amp; Unboxing Photos
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(true)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#0F3D3E] dark:bg-[#5EEAD4] px-4 py-2 text-xs font-semibold text-white dark:text-[#071A1B] shadow-xs hover:opacity-95 whitespace-nowrap"
                >
                  <MessageSquarePlus className="h-4 w-4 shrink-0" />
                  <span>Write Review &amp; Photo</span>
                </button>
              </div>

              {(() => {
                const photoReviewsCount = productReviews.filter(
                  (r) => r.photos && r.photos.length > 0
                ).length;
                const filteredReviews =
                  reviewFilter === 'photos'
                    ? productReviews.filter((r) => r.photos && r.photos.length > 0)
                    : productReviews;

                return (
                  <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
                    {/* Rating Summary & 5-to-1 Star Breakdown */}
                    <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 space-y-3 h-fit">
                      <div className="flex items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#0F3D3E] dark:bg-[#5EEAD4] text-white dark:text-[#071A1B]">
                          <span className="font-mono-num text-xl font-bold leading-none">
                            {reviewCount > 0 ? avgRating.toFixed(1) : '5.0'}
                          </span>
                          <span className="text-[9px] font-semibold uppercase tracking-wider opacity-80 mt-0.5">
                            {reviewCount > 0 ? '/ 5.0' : 'New'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-0.5 text-[#F59E0B]">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  reviewCount === 0 || i < Math.round(avgRating)
                                    ? 'fill-current'
                                    : 'text-gray-300 dark:text-white/20'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                            {reviewCount > 0
                              ? `${reviewCount} Verified ${reviewCount === 1 ? 'Review' : 'Reviews'}`
                              : 'No customer reviews yet'}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                            {photoReviewsCount > 0
                              ? `${photoReviewsCount} with customer photos`
                              : 'Upload your unboxing photo'}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5 border-t border-gray-100 dark:border-white/10 pt-3">
                        {[5, 4, 3, 2, 1].map((star) => {
                          const starCount = productReviews.filter(
                            (r) => Math.round(r.rating) === star
                          ).length;
                          const pct =
                            reviewCount > 0
                              ? Math.round((starCount / reviewCount) * 100)
                              : 0;
                          return (
                            <div
                              key={star}
                              className="flex items-center gap-2 text-[11px]"
                            >
                              <span className="font-mono-num w-6 font-semibold text-[#112425] dark:text-[#FAF9F6]">
                                {star}★
                              </span>
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                                <div
                                  className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-mono-num w-8 text-right text-gray-500 dark:text-[#FAF9F6]/65">
                                {starCount}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Reviews List + Filter */}
                    <div className="space-y-3">
                      {reviewCount > 0 && (
                        <LayoutGroup id={`detail-rev-filter-${product.id}`}>
                          <div className="flex flex-wrap items-center gap-2">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setReviewFilter('all')}
                              className={`relative overflow-hidden min-h-[34px] rounded-xl px-3 py-1 text-xs font-semibold transition-colors duration-300 whitespace-nowrap ${
                                reviewFilter === 'all'
                                  ? 'text-white dark:text-[#071A1B]'
                                  : 'border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-gray-600 dark:text-[#FAF9F6]/75'
                              }`}
                            >
                              {reviewFilter === 'all' && (
                                <motion.span
                                  layoutId={`detail-rev-pill-${product.id}`}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 175,
                                    damping: 24,
                                    mass: 1.05,
                                  }}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl bg-[#0F3D3E] dark:bg-[#5EEAD4]"
                                />
                              )}
                              <span className="relative z-10">
                                All Reviews ({reviewCount})
                              </span>
                            </motion.button>
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => setReviewFilter('photos')}
                              className={`relative overflow-hidden min-h-[34px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold transition-colors duration-300 whitespace-nowrap ${
                                reviewFilter === 'photos'
                                  ? 'text-white'
                                  : 'border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-gray-600 dark:text-[#FAF9F6]/75'
                              }`}
                            >
                              {reviewFilter === 'photos' && (
                                <motion.span
                                  layoutId={`detail-rev-pill-${product.id}`}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 175,
                                    damping: 24,
                                    mass: 1.05,
                                  }}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl bg-[#E05A36]"
                                />
                              )}
                              <Camera className="relative z-10 h-3.5 w-3.5 shrink-0" />
                              <span className="relative z-10">
                                With Photos ({photoReviewsCount})
                              </span>
                            </motion.button>
                          </div>
                        </LayoutGroup>
                      )}

                      {filteredReviews.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-white/15 bg-white dark:bg-[#0D2728] p-6 text-center space-y-2.5">
                          <p className="text-sm font-semibold text-[#112425] dark:text-[#FAF9F6]">
                            {reviewCount === 0
                              ? 'Be the first to review this Thermex model'
                              : 'No reviews with uploaded photos yet'}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-[#FAF9F6]/65 max-w-md mx-auto">
                            Share your thermal retention feedback, finish impression, and real table or unboxing photos with fellow shoppers.
                          </p>
                          <button
                            type="button"
                            onClick={() => setIsReviewModalOpen(true)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-terracotta-cta px-4 py-2 text-xs font-semibold text-white shadow-xs whitespace-nowrap"
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" />
                            <span>Add First Review</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                          {filteredReviews.map((rev) => (
                            <div
                              key={rev.id}
                              className="rounded-2xl border border-gray-200/90 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#112425] dark:text-[#FAF9F6]">
                                    {rev.reviewerName}
                                  </span>
                                  <span className="inline-flex items-center gap-0.5 text-[#F59E0B]">
                                    {Array.from({ length: rev.rating }).map((_, idx) => (
                                      <Star key={idx} className="h-3 w-3 fill-current" />
                                    ))}
                                  </span>
                                </div>
                                <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                  {rev.verifiedPurchase ? 'Verified Buyer' : 'Verified'}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
                                “{rev.comment}”
                              </p>
                              {rev.photos && rev.photos.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                  {rev.photos.map((photoSrc, pIdx) => (
                                    <button
                                      key={pIdx}
                                      type="button"
                                      onClick={() => setZoomedReviewPhoto(photoSrc)}
                                      aria-label={`Zoom photo ${pIdx + 1} by ${rev.reviewerName}`}
                                      className="relative h-14 w-14 overflow-hidden rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] hover:opacity-90"
                                    >
                                      <img
                                        src={photoSrc}
                                        alt={`Customer photo ${pIdx + 1}`}
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-cover"
                                      />
                                      <span className="absolute right-0.5 bottom-0.5 rounded bg-black/55 p-0.5 text-white">
                                        <Camera className="h-2.5 w-2.5" />
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                              <p className="mt-2 text-[10.5px] text-gray-400 dark:text-[#FAF9F6]/50">
                                {rev.location} · {rev.dateLabel}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </motion.div>

        {zoomedReviewPhoto && (
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
            onClick={() => setZoomedReviewPhoto(null)}
          >
            <div className="relative max-w-xl w-full overflow-hidden rounded-2xl bg-white dark:bg-[#0D2728] p-2">
              <button
                type="button"
                onClick={() => setZoomedReviewPhoto(null)}
                aria-label="Close zoomed photo"
                className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
              <img
                src={zoomedReviewPhoto}
                alt="Customer review upload"
                className="max-h-[75vh] w-full rounded-xl object-contain"
              />
            </div>
          </div>
        )}

        <ReviewComposerModal
          isOpen={isReviewModalOpen}
          initialProductId={product.id}
          onClose={() => setIsReviewModalOpen(false)}
        />

        <SizeGuideModal
          isOpen={isSizeGuideOpen}
          initialCategory={product.category}
          onClose={() => setIsSizeGuideOpen(false)}
        />
      </div>
    </AnimatePresence>
  );
};
