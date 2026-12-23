import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Heart,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { buildCartVariantKey, useStore } from '../context/StoreContext';
import { Product, ProductSelection } from '../types/store';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { ProductVisual } from './ProductVisual';
import { trackClick } from '../utils/analytics';
import { formatPkrNoBreak } from '../utils/formatters';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onMoveToCart: (product: Product, selection?: ProductSelection) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
  onMoveToCart,
}) => {
  const {
    wishlist,
    products,
    removeFromWishlist,
    clearWishlist,
    isInCart,
  } = useStore();

  const resolvedEntries = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    return wishlist
      .map((entry) => {
        const product = productMap.get(entry.productId);
        if (!product) return null;

        const matchedSize = entry.selectedSize
          ? product.sizes?.find((sz) => sz.label === entry.selectedSize)
          : product.sizes?.[0];
        const unitPrice = matchedSize?.pricePkr ?? entry.unitPricePkr ?? product.pricePkr;
        const comparePrice = matchedSize?.comparePricePkr ?? product.comparePricePkr;

        const selection: ProductSelection = {
          selectedColor: entry.selectedColor,
          selectedModelCode: entry.selectedModelCode,
          selectedSize: entry.selectedSize,
          unitPricePkr: unitPrice,
          selectedImage: entry.selectedImage || product.image,
        };
        const variantKey =
          product.colors?.length || product.sizes?.length
            ? buildCartVariantKey(product.id, selection)
            : undefined;

        return {
          entry,
          product,
          selection,
          variantKey,
          unitPrice,
          comparePrice,
          displayImage: entry.selectedImage || product.image,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [wishlist, products]);

  const availableEntries = resolvedEntries.filter(
    (item) => item.product.stockStatus !== 'Out of Stock'
  );

  const totalRetailSavings = resolvedEntries.reduce((sum, item) => {
    if (item.comparePrice && item.comparePrice > item.unitPrice) {
      return sum + (item.comparePrice - item.unitPrice);
    }
    return sum;
  }, 0);

  const handleAddAllToCart = () => {
    if (availableEntries.length === 0) return;
    trackClick('wishlist_add_all_to_cart');
    availableEntries.forEach(({ product, selection }) => {
      onMoveToCart(product, selection);
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 310 }}
            aria-label="Saved Wishlist Items"
            className="relative z-10 flex h-[100dvh] max-h-full w-full max-w-md flex-col bg-[#FAF9F6] dark:bg-[#071A1B] shadow-2xl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] px-5 py-3.5 sm:py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E05A36]/12 dark:bg-[#F59E0B]/15 text-[#E05A36] dark:text-[#F59E0B]">
                  <Heart className="h-4.5 w-4.5 fill-current" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Saved Wishlist
                  </h2>
                  <p className="font-mono-num text-[11px] text-gray-500 dark:text-[#FAF9F6]/60">
                    <AnimatedNumber value={resolvedEntries.length} durationMs={1300} /> saved{' '}
                    {resolvedEntries.length === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close wishlist drawer"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {resolvedEntries.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E05A36]/10 dark:bg-[#F59E0B]/15 text-[#E05A36] dark:text-[#F59E0B]">
                    <Heart className="h-7 w-7" />
                  </div>
                  <h3 className="font-display mt-4 text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Your wishlist is empty
                  </h3>
                  <p className="mt-1.5 max-w-xs text-sm text-gray-500 dark:text-[#FAF9F6]/65">
                    Tap the heart button on any Thermex flask, cooler, hotpot, or
                    bridal giftset to save it here for quick access later.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 min-h-[44px] rounded-xl bg-emerald-luxury px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    Explore Thermex Catalog
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Bundle Suggestion Hint */}
                  <div className="rounded-2xl border border-[#0F3D3E]/15 dark:border-[#5EEAD4]/20 bg-white dark:bg-[#0D2728] p-3.5 text-xs text-gray-600 dark:text-[#FAF9F6]/80 flex items-start gap-2.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#E05A36] dark:text-[#F59E0B] mt-0.5" />
                    <p>
                      Move any <strong className="text-[#112425] dark:text-white">2+ saved items</strong>{' '}
                      or a <strong className="text-[#112425] dark:text-white">Bridal Giftset</strong> to your
                      cart to unlock up to <strong className="text-[#15803D] dark:text-[#4ADE80]">10% extra bundle savings</strong> automatically.
                    </p>
                  </div>

                  <ul className="space-y-3">
                    {resolvedEntries.map(
                      ({
                        entry,
                        product,
                        selection,
                        variantKey,
                        unitPrice,
                        comparePrice,
                        displayImage,
                      }) => {
                        const isOutOfStock = product.stockStatus === 'Out of Stock';
                        const inBag = isInCart(product.id, variantKey);
                        const variantLabel = [
                          entry.selectedModelCode && entry.selectedColor
                            ? `${entry.selectedModelCode} · ${entry.selectedColor}`
                            : entry.selectedColor,
                          entry.selectedSize,
                        ]
                          .filter(Boolean)
                          .join(' · ');

                        return (
                          <li
                            key={product.id}
                            className="flex gap-3 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-3"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectProduct(product);
                              }}
                              aria-label={`View ${product.title}`}
                              className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#FAF9F6] dark:bg-[#F5F2EB] border border-gray-100 dark:border-white/10"
                            >
                              <ProductVisual
                                image={displayImage}
                                title={product.title}
                                fit="contain"
                              />
                            </button>

                            <div className="flex flex-1 flex-col justify-between min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onSelectProduct(product);
                                  }}
                                  className="min-w-0 text-left hover:underline"
                                >
                                  <h4 className="text-xs font-semibold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
                                    {product.title}
                                  </h4>
                                  {variantLabel && (
                                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-[#0F3D3E] dark:text-[#5EEAD4] break-words">
                                      {variantLabel}
                                    </p>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    trackClick('wishlist_remove', { product });
                                    removeFromWishlist(product.id);
                                  }}
                                  aria-label={`Remove ${product.title} from wishlist`}
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-[#DC2626]"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="mt-2 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-baseline gap-x-3.5 gap-y-0.5 flex-wrap">
                                    <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                                      <AnimatedPrice amount={unitPrice} durationMs={1600} />
                                    </span>
                                    {comparePrice && comparePrice > unitPrice && (
                                      <span className="font-mono-num text-[11px] text-gray-500/85 dark:text-[#FAF9F6]/50 line-through decoration-[#DC2626]/70 whitespace-nowrap">
                                        {formatPkrNoBreak(comparePrice)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={isOutOfStock}
                                  onClick={() => {
                                    trackClick('wishlist_move_to_cart', { product });
                                    onMoveToCart(product, selection);
                                  }}
                                  className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition shrink-0 ${
                                    isOutOfStock
                                      ? 'cursor-not-allowed bg-gray-100 dark:bg-white/10 text-gray-400'
                                      : inBag
                                      ? 'bg-[#15803D] text-white'
                                      : 'bg-terracotta-cta text-white hover:brightness-105'
                                  }`}
                                >
                                  {inBag ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 shrink-0" />
                                      <span>In Cart</span>
                                    </>
                                  ) : isOutOfStock ? (
                                    <span>Sold Out</span>
                                  ) : (
                                    <>
                                      <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                                      <span>Move to Cart</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      }
                    )}
                  </ul>
                </div>
              )}
            </div>

            {/* Footer */}
            {resolvedEntries.length > 0 && (
              <div className="border-t border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5 space-y-3">
                {totalRetailSavings > 0 && (
                  <div className="flex items-center justify-between text-xs font-medium text-gray-600 dark:text-[#FAF9F6]/75">
                    <span>Catalog Markdown Savings</span>
                    <span className="font-mono-num font-bold text-[#15803D] dark:text-[#4ADE80] whitespace-nowrap">
                      {formatPkrNoBreak(totalRetailSavings)} OFF
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      trackClick('wishlist_clear_all');
                      clearWishlist();
                    }}
                    className="min-h-[44px] sm:min-h-[46px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 sm:px-4 py-2 text-xs font-semibold text-gray-700 dark:text-[#FAF9F6]/80 hover:border-red-300 hover:text-[#DC2626] shrink-0 whitespace-nowrap"
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    disabled={availableEntries.length === 0}
                    onClick={handleAddAllToCart}
                    className="min-h-[44px] sm:min-h-[46px] flex-1 inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl bg-emerald-luxury px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                  >
                    <ShoppingBag className="h-4 w-4 shrink-0" />
                    <span>
                      Add All to Cart (
                      <AnimatedNumber value={availableEntries.length} durationMs={1300} />)
                    </span>
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
