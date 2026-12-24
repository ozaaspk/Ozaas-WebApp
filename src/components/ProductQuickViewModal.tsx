import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import {
  buildCartVariantKey,
  resolveVariantImage,
  useStore,
} from '../context/StoreContext';
import { Product, ProductSelection } from '../types/store';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { ProductVisual } from './ProductVisual';
import { SizeGuideModal } from './SizeGuideModal';
import { ThermexLogo } from './ThermexLogo';
import { trackClick, trackProductView } from '../utils/analytics';
import { formatPkrNoBreak } from '../utils/formatters';
import { isDarkSwatch, isLightSwatch, preloadImages } from '../utils/imagePreload';

interface ProductQuickViewModalProps {
  product: Product | null;
  onClose: () => void;
  onOpenFullDetails: (product: Product) => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    sourceEl?: HTMLElement | null,
    selection?: ProductSelection
  ) => void;
}

export const ProductQuickViewModal: React.FC<ProductQuickViewModalProps> = ({
  product,
  onClose,
  onOpenFullDetails,
  onAddToCart,
}) => {
  const { isInCart, isInWishlist, toggleWishlist, getProductReviewStats } =
    useStore();
  const [quantity, setQuantity] = useState(1);
  const [colorIdx, setColorIdx] = useState(0);
  const [dropSplashKey, setDropSplashKey] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [btnBounceKey, setBtnBounceKey] = useState(0);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const photoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuantity(1);
    setColorIdx(0);
    setDropSplashKey(0);
    setSizeIdx(0);
    setBtnBounceKey(0);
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

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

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
  const totalPkr = unitPrice * quantity;
  const savingsPkr =
    comparePrice && comparePrice > unitPrice ? comparePrice - unitPrice : 0;
  const discountPct =
    comparePrice && comparePrice > unitPrice
      ? Math.round((savingsPkr / comparePrice) * 100)
      : 0;

  const { avgRating, count: reviewCount } = getProductReviewStats(product.id);

  const handleAdd = () => {
    if (isOutOfStock) return;
    setBtnBounceKey((k) => k + 1);
    onAddToCart(product, quantity, photoRef.current, currentSelection);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        />

        <motion.div
          initial={{ y: 40, opacity: 0.7, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.98 }}
          transition={{ type: 'spring', damping: 28, stiffness: 320 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.title}`}
          className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl sm:rounded-3xl"
        >
          {/* Compact Top Header Strip */}
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-white/10 px-4 py-2.5 sm:px-6">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E05A36] dark:text-[#F59E0B]">
              Quick View Preview
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100/80 dark:bg-white/10 text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-200 dark:hover:bg-white/20"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 overflow-y-auto md:grid-cols-[1fr_1.12fr]">
            {/* Studio Photo Stage */}
            <div
              ref={photoRef}
              className="relative flex aspect-[4/3] md:aspect-auto md:min-h-[340px] items-center justify-center bg-[#FAF9F6] dark:bg-[#F5F2EB] p-4 sm:p-6 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/10 overflow-hidden"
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

              {discountPct > 0 && !isOutOfStock && (
                <span className="font-mono-num absolute top-3 left-3 z-10 rounded-lg bg-[#0F3D3E]/92 px-2.5 py-1 text-[11px] font-bold text-white">
                  -<AnimatedNumber value={discountPct} suffix="% OFF" durationMs={1200} />
                </span>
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
                <span className="font-mono-num absolute bottom-3 left-3 z-10 rounded-lg bg-[#112425]/85 px-2.5 py-1 text-[11px] font-bold text-white">
                  {activeColor.modelCode}
                  {activeColor.note ? ` · ${activeColor.note}` : ''}
                </span>
              )}
            </div>

            {/* Interactive Quick Variant & Cart Controls */}
            <div className="flex flex-col justify-between p-4 sm:p-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] sm:text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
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

                <h2 className="font-display mt-2 text-lg sm:text-xl font-bold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
                  {product.title}
                </h2>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  {reviewCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenFullDetails(product);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#112425] dark:text-[#FAF9F6] hover:text-[#E05A36] dark:hover:text-[#F59E0B]"
                    >
                      <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                      <span className="font-mono-num">{avgRating.toFixed(1)}</span>
                      <span className="text-gray-500 dark:text-[#FAF9F6]/65 font-normal underline">
                        ({reviewCount} verified{' '}
                        {reviewCount === 1 ? 'review' : 'reviews'})
                      </span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 dark:text-[#FAF9F6]/65">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                      Official Thermex™ Stock
                    </span>
                  )}
                  {product.capacityOrSpec && (
                    <>
                      <span aria-hidden="true" className="text-gray-300 dark:text-white/20">
                        ·
                      </span>
                      <span className="text-[11px] font-medium text-[#0F3D3E] dark:text-[#5EEAD4]">
                        {product.capacityOrSpec}
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-baseline gap-x-4 sm:gap-x-5 gap-y-1">
                  <span className="font-mono-num text-xl sm:text-2xl font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                    <AnimatedPrice amount={unitPrice} durationMs={1350} />
                  </span>
                  {comparePrice && comparePrice > unitPrice && (
                    <span className="font-mono-num text-xs sm:text-sm font-medium text-gray-500/90 dark:text-[#FAF9F6]/55 line-through decoration-[#DC2626]/75 dark:decoration-[#FCA5A5]/75 decoration-[1.5px] whitespace-nowrap">
                      {formatPkrNoBreak(comparePrice)}
                    </span>
                  )}
                  {savingsPkr > 0 && (
                    <span className="font-mono-num text-xs font-bold text-[#15803D] dark:text-[#4ADE80] whitespace-nowrap">
                      Save {formatPkrNoBreak(savingsPkr)}
                    </span>
                  )}
                </div>

                {/* Color Variant Selector */}
                {colors && colors.length > 0 && (
                  <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                      <span className="font-semibold text-gray-700 dark:text-[#FAF9F6]/85">
                        Color / Finish
                      </span>
                      <span className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] break-words">
                        {activeColor?.modelCode ? `${activeColor.modelCode} — ` : ''}
                        {activeColor?.name}
                      </span>
                    </div>
                    <LayoutGroup id={`qv-swatch-${product.id}`}>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {colors.map((col, idx) => {
                          const selected = idx === colorIdx;
                          return (
                            <motion.button
                              key={`${col.modelCode || col.name}-${idx}`}
                              type="button"
                              whileTap={{ scale: 0.94 }}
                              onClick={() => {
                                if (idx !== colorIdx) {
                                  setDropSplashKey((k) => k + 1);
                                }
                                setColorIdx(idx);
                              }}
                              className={`relative flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'border-transparent text-[#112425] dark:text-white font-semibold'
                                  : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-gray-700 dark:text-[#FAF9F6]/80 hover:border-gray-300'
                              }`}
                            >
                              {selected && (
                                <motion.span
                                  layoutId={`qv-liquid-pill-${product.id}`}
                                  transition={{
                                    type: 'spring',
                                    stiffness: 175,
                                    damping: 24,
                                    mass: 1.05,
                                  }}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl border-2 border-[#E05A36] dark:border-[#F59E0B] bg-[#E05A36]/10 dark:bg-[#F59E0B]/15"
                                />
                              )}
                              <span
                                className={`relative z-10 h-3.5 w-3.5 shrink-0 rounded-full border ${
                                  selected
                                    ? isLightSwatch(col.hex)
                                      ? 'border-gray-500 dark:border-white/90'
                                      : isDarkSwatch(col.hex)
                                      ? 'border-black/80 dark:border-white/85'
                                      : 'border-black/45 dark:border-white/80'
                                    : isLightSwatch(col.hex)
                                    ? 'border-gray-400/95 dark:border-white/55'
                                    : isDarkSwatch(col.hex)
                                    ? 'border-black/50 dark:border-white/50'
                                    : 'border-black/20 dark:border-white/30'
                                }`}
                                style={{ backgroundColor: col.hex }}
                              />
                              <span className="relative z-10">{col.name}</span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </LayoutGroup>
                  </div>
                )}

                {/* Size Selector */}
                {sizes && sizes.length > 0 && (
                  <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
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
                    <LayoutGroup id={`qv-size-${product.id}`}>
                      <div
                        className={`mt-2 grid gap-1.5 ${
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
                              className={`relative overflow-hidden min-h-[36px] flex flex-wrap items-center justify-center gap-x-1.5 text-center rounded-xl border px-2 py-1.5 text-[11px] sm:text-xs font-semibold leading-tight transition-colors duration-300 ${
                                spanFull ? 'col-span-2' : ''
                              } ${
                                selected
                                  ? 'border-transparent text-white dark:text-[#071A1B]'
                                  : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6]'
                              }`}
                            >
                              {selected && (
                                <motion.span
                                  layoutId={`qv-size-pill-${product.id}`}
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
                                  · <AnimatedPrice amount={sz.pricePkr} durationMs={1100} />
                                </span>
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    </LayoutGroup>
                  </div>
                )}

                <p className="mt-3.5 text-xs sm:text-[13px] leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80">
                  {product.description}
                </p>

                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-[#FAF9F6]/70">
                  <Truck className="h-3.5 w-3.5 shrink-0 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                  <span>Same-day Karachi COD · Nationwide &amp; Worldwide delivery</span>
                </p>
              </div>

              {/* Action Bar */}
              <div className="mt-4 space-y-2 border-t border-gray-100 dark:border-white/10 pt-3.5">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {/* Compact Quantity Stepper */}
                  <div className="flex h-10 shrink-0 items-center rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-full w-7 sm:w-8 items-center justify-center text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10 rounded-l-xl active:scale-90 transition"
                    >
                      <Minus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    </button>
                    <span className="font-mono-num min-w-[1.25rem] sm:min-w-[1.5rem] text-center text-xs font-bold text-[#112425] dark:text-[#FAF9F6]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="flex h-full w-7 sm:w-8 items-center justify-center text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100 dark:hover:bg-white/10 rounded-r-xl active:scale-90 transition"
                    >
                      <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    </button>
                  </div>

                  {/* Generous Single-Line Add to Cart Button */}
                  <motion.button
                    key={`qv-add-${btnBounceKey}`}
                    type="button"
                    disabled={isOutOfStock}
                    onClick={handleAdd}
                    whileTap={isOutOfStock ? undefined : { scale: 0.96 }}
                    className={`h-10 min-w-0 flex-1 flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl px-2 sm:px-4 text-[10.5px] sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      isOutOfStock
                        ? 'bg-gray-100 dark:bg-white/10 text-gray-400 cursor-not-allowed'
                        : alreadyAdded
                        ? 'bg-emerald-luxury text-white shadow-sm'
                        : 'bg-terracotta-cta text-white shadow-sm hover:brightness-105'
                    }`}
                  >
                    {alreadyAdded ? (
                      <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    ) : (
                      <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">
                      {alreadyAdded ? 'Add Another' : 'Add to Cart'} ·{' '}
                      <AnimatedPrice amount={totalPkr} durationMs={1100} />
                    </span>
                  </motion.button>

                  {/* Compact Wishlist Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      const saved = toggleWishlist(product, currentSelection);
                      trackClick(saved ? 'wishlist_add' : 'wishlist_remove', {
                        product,
                      });
                    }}
                    aria-label={wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
                    aria-pressed={wishlisted}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition active:scale-90 ${
                      wishlisted
                        ? 'border-[#E05A36]/45 bg-[#E05A36] text-white'
                        : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6] hover:border-[#E05A36]'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>

                {/* Single-Line Full Details Trigger */}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFullDetails(product);
                  }}
                  className="min-h-[40px] w-full flex items-center justify-center gap-1 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-2 sm:px-4 py-2 text-[10px] sm:text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:border-[#0F3D3E]/45 whitespace-nowrap active:scale-[0.98] transition"
                >
                  <span>Full Details, WhatsApp &amp; Photo Reviews</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>

        <SizeGuideModal
          isOpen={isSizeGuideOpen}
          initialCategory={product.category}
          onClose={() => setIsSizeGuideOpen(false)}
        />
      </div>
    </AnimatePresence>
  );
};
