import React, { memo, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Eye, Plus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';
import { trackClick, trackProductImpression } from '../utils/analytics';
import { formatPkr } from '../utils/formatters';

interface ProductCardProps {
  product: Product;
  index?: number;
  onQuickView: (product: Product) => void;
  onAddToCart: (product: Product, sourceEl?: HTMLElement | null) => void;
}

export const ProductCard: React.FC<ProductCardProps> = memo(
  ({ product, index = 0, onQuickView, onAddToCart }) => {
    const { isInCart, getCartQuantity } = useStore();
    const cardRef = useRef<HTMLElement | null>(null);
    const imgWrapRef = useRef<HTMLDivElement | null>(null);
    const [btnBounceKey, setBtnBounceKey] = useState(0);

    useEffect(() => {
      const el = cardRef.current;
      if (!el || typeof IntersectionObserver === 'undefined') {
        trackProductImpression(product);
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            trackProductImpression(product);
            observer.disconnect();
          }
        },
        { threshold: 0.35 }
      );
      observer.observe(el);
      return () => observer.disconnect();
    }, [product]);

    const isOutOfStock = product.stockStatus === 'Out of Stock';
    const added = isInCart(product.id);
    const qtyInCart = getCartQuantity(product.id);

    const handleAdd = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isOutOfStock) return;
      setBtnBounceKey((k) => k + 1);
      onAddToCart(product, imgWrapRef.current);
    };

    const handleOpenDetail = () => {
      trackClick('product_card', { product });
      onQuickView(product);
    };

    const discountPct =
      product.comparePricePkr && product.comparePricePkr > product.pricePkr
        ? Math.round(
            ((product.comparePricePkr - product.pricePkr) /
              product.comparePricePkr) *
              100
          )
        : 0;

    return (
      <motion.article
        ref={cardRef}
        onClick={handleOpenDetail}
        initial={{ opacity: 0, y: 26, scale: 0.985 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: false, amount: 0.08 }}
        transition={{
          duration: 0.42,
          delay: Math.min((index % 4) * 0.045, 0.14),
          ease: [0.16, 1, 0.3, 1],
        }}
        className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] dark:border-white/10 bg-white dark:bg-[#0D2728] shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:shadow-md dark:hover:border-white/20 will-change-transform"
      >
        {/* Crisp Studio Photo Pedestal */}
        <div
          ref={imgWrapRef}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF9F6] dark:bg-[#F5F2EB] border-b border-gray-100 dark:border-white/10"
        >
          <div className="h-full w-full transition-transform duration-200 ease-out group-hover:scale-105">
            <ProductVisual image={product.image} title={product.title} fit="contain" />
          </div>

          {isOutOfStock ? (
            <span className="absolute top-2 left-2 sm:top-3 sm:left-3 rounded-lg bg-[#112425]/85 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-white">
              Out of Stock
            </span>
          ) : discountPct > 0 ? (
            <span className="font-mono-num absolute top-2 left-2 sm:top-3 sm:left-3 rounded-lg bg-[#0F3D3E]/92 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-white">
              -{discountPct}%
            </span>
          ) : null}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenDetail();
            }}
            aria-label={`Quick view ${product.title}`}
            className="hidden sm:flex absolute right-3 bottom-3 h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-[#0F3D3E] shadow-sm border border-gray-200/80 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {/* Product Metadata & Action (2-column mobile & 4-column desktop) */}
        <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-4 lg:p-5">
          <div>
            <p className="flex items-center gap-1 text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60 truncate">
              <span className="truncate">{product.category}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span
                className={`hidden sm:inline shrink-0 ${
                  isOutOfStock
                    ? 'text-[#DC2626] dark:text-[#FCA5A5] font-semibold'
                    : 'text-[#0F3D3E] dark:text-[#5EEAD4]'
                }`}
              >
                {product.stockStatus}
              </span>
            </p>

            <h3 className="mt-1 line-clamp-2 min-h-[2.25rem] sm:min-h-[2.75rem] text-xs sm:text-[15px] font-semibold leading-snug text-[#112425] dark:text-[#FAF9F6]">
              {product.title}
            </h3>

            {product.capacityOrSpec && (
              <p className="mt-1 hidden sm:block text-xs text-gray-500 dark:text-[#FAF9F6]/60 truncate">
                {product.capacityOrSpec}
              </p>
            )}
          </div>

          <div className="mt-2.5 sm:mt-4 pt-2.5 sm:pt-3 border-t border-gray-100 dark:border-white/10">
            <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
              <span className="font-mono-num text-sm sm:text-base font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                {formatPkr(product.pricePkr)}
              </span>
              {product.comparePricePkr &&
                product.comparePricePkr > product.pricePkr && (
                  <span className="font-mono-num text-[11px] sm:text-xs text-gray-400 dark:text-[#FAF9F6]/45 line-through">
                    {formatPkr(product.comparePricePkr)}
                  </span>
                )}
            </div>

            <motion.button
              key={`btn-${btnBounceKey}`}
              type="button"
              disabled={isOutOfStock}
              onClick={handleAdd}
              initial={
                btnBounceKey > 0
                  ? { scale: 0.88, y: 2 }
                  : false
              }
              animate={
                btnBounceKey > 0
                  ? {
                      scale: [0.88, 1.07, 0.97, 1],
                      y: [2, -3, 1, 0],
                    }
                  : { scale: 1, y: 0 }
              }
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              whileTap={isOutOfStock ? undefined : { scale: 0.9 }}
              className={`mt-2.5 sm:mt-3 min-h-[40px] sm:min-h-[44px] w-full flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                isOutOfStock
                  ? 'cursor-not-allowed bg-gray-100 dark:bg-white/10 text-gray-400 dark:text-white/40'
                  : added
                  ? 'bg-[#15803D] text-white shadow-sm'
                  : 'bg-terracotta-cta text-white shadow-sm hover:brightness-105'
              }`}
            >
              {added ? (
                <>
                  <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span>{qtyInCart > 1 ? `Added (${qtyInCart})` : 'Added'}</span>
                </>
              ) : isOutOfStock ? (
                <span>Sold Out</span>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span>Add to Cart</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </motion.article>
    );
  }
);
ProductCard.displayName = 'ProductCard';
