import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, MessageCircle, Minus, Plus, ShieldCheck, Truck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';
import { buildWhatsAppUrl, formatPkr } from '../utils/formatters';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    sourceEl?: HTMLElement | null
  ) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onAddToCart,
}) => {
  const { isInCart } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [btnBounceKey, setBtnBounceKey] = useState(0);
  const photoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  if (!product) return null;

  const isOutOfStock = product.stockStatus === 'Out of Stock';
  const alreadyAdded = isInCart(product.id);
  const totalPkr = product.pricePkr * quantity;

  const handleAdd = () => {
    if (isOutOfStock) return;
    setBtnBounceKey((k) => k + 1);
    onAddToCart(product, quantity, photoRef.current);
  };

  const whatsappMessage = `Assalam-o-Alaikum OZAAS! I want to order:\n• Product: ${product.title}\n• Quantity: ${quantity}\n• Price: ${formatPkr(totalPkr)}\nPlease confirm delivery availability for my city / country.`;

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
            {/* Clean Studio Photo Pedestal */}
            <div
              ref={photoRef}
              className="relative flex aspect-[4/3] md:aspect-auto md:min-h-[400px] items-center justify-center bg-[#FAF9F6] dark:bg-[#F5F2EB] p-5 sm:p-7 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/10"
            >
              <div className="h-full w-full overflow-hidden rounded-2xl">
                <ProductVisual
                  image={product.image}
                  title={product.title}
                  fit="contain"
                />
              </div>
            </div>

            {/* Purchase Module */}
            <div className="flex flex-col justify-between p-5 sm:p-7">
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
                  <span>{product.category}</span>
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

                <h2 className="font-display mt-2 text-xl font-bold leading-snug text-[#112425] dark:text-[#FAF9F6] sm:text-2xl">
                  {product.title}
                </h2>

                {product.capacityOrSpec && (
                  <p className="mt-1.5 text-xs font-medium text-[#0F3D3E] dark:text-[#5EEAD4]">
                    {product.capacityOrSpec}
                  </p>
                )}

                <div className="mt-4 flex items-baseline gap-3">
                  <span className="font-mono-num text-2xl font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                    {formatPkr(product.pricePkr)}
                  </span>
                  {product.comparePricePkr &&
                    product.comparePricePkr > product.pricePkr && (
                      <span className="font-mono-num text-sm text-gray-400 dark:text-[#FAF9F6]/45 line-through">
                        {formatPkr(product.comparePricePkr)}
                      </span>
                    )}
                </div>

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
                    <span>100% Original inspected quality</span>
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
                      {quantity}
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
                    className={`min-h-[48px] w-full flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors ${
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
                        <span className="truncate">
                          Added to Cart · {formatPkr(totalPkr)}
                        </span>
                      </>
                    ) : (
                      <span className="truncate">
                        Add to Cart · {formatPkr(totalPkr)}
                      </span>
                    )}
                  </motion.button>

                  <a
                    href={buildWhatsAppUrl(whatsappMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[46px] w-full flex items-center justify-center gap-2 rounded-xl bg-whatsapp-cta px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>Order on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
