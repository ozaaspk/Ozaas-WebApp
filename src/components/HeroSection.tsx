import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import heroKitchenImg from '../assets/images/hero_ozaas_kitchen_1796303145816.jpg';
import heroFlaskImg from '../assets/images/flask_brushed_silver_1796303147024.jpg';
import heroWoodImg from '../assets/images/wooden_spoon_set_1796303146982.jpg';
import heroCutleryImg from '../assets/images/cutlery_boxed_set_1796303147706.jpg';
import { ProductCategory } from '../types/store';
import { trackClick, trackHeroSlideImpression } from '../utils/analytics';
import { buildWhatsAppUrl } from '../utils/formatters';

interface HeroSectionProps {
  onExploreCatalog: () => void;
  onSelectCategory: (category: ProductCategory) => void;
}

interface HeroSlide {
  id: string;
  image: string;
  kicker: string;
  headline: string;
  subtext: string;
  category: ProductCategory;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-kitchen',
    image: heroKitchenImg,
    kicker: 'OZAAS · Ideas Life · Pakistan & Worldwide',
    headline: 'Thoughtful Kitchenware & Thermal Craft for Everyday Living',
    subtext:
      '24-hour vacuum thermal flasks, seasoned natural wood utensils, and heavy-gauge cutlery delivered across Pakistan & worldwide.',
    category: 'Vacuum Flasks',
  },
  {
    id: 'slide-flasks',
    image: heroFlaskImg,
    kicker: 'Thermal Collection · 24h Retention',
    headline: 'Insulated Vacuum Flasks Built for Pakistani Chai & Kahwa',
    subtext:
      'Glass-refill & stainless thermal jugs with precision pour spouts and elegant floral finishes.',
    category: 'Vacuum Flasks',
  },
  {
    id: 'slide-wood',
    image: heroWoodImg,
    kicker: 'Natural Woodwork · Non-Stick Safe',
    headline: 'Handcrafted Wooden Spoons, Doi Ladles & Rolling Pins',
    subtext:
      'Smoothly finished seasoned hardwood utensils engineered to protect granite, ceramic, and non-stick pans.',
    category: 'Wooden Kitchenware',
  },
  {
    id: 'slide-cutlery',
    image: heroCutleryImg,
    kicker: 'Mirror-Finish 18/10 Stainless Steel',
    headline: 'Heavy-Gauge Table Spoons, Forks & Serving Cutlery Sets',
    subtext:
      'Heirloom-grade mirror polish balanced in hand for family dining and formal hospitality.',
    category: 'Stainless Steel Cutlery',
  },
];

const slideVariants = {
  enter: (dir: number) => ({
    x: dir >= 0 ? '100%' : '-100%',
    opacity: 0.92,
    zIndex: 2,
  }),
  center: {
    x: '0%',
    opacity: 1,
    zIndex: 2,
  },
  exit: {
    x: '0%',
    opacity: 1,
    zIndex: 1,
  },
};

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreCatalog,
  onSelectCategory,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [{ index: activeIndex, direction }, setSlideState] = useState<{
    index: number;
    direction: 1 | -1;
  }>({ index: 0, direction: 1 });
  const [isPaused, setIsPaused] = useState(false);

  // Preload all hero images on mount so sliding has zero blank/white flash
  useEffect(() => {
    HERO_SLIDES.forEach((slide) => {
      const img = new Image();
      img.src = slide.image;
    });
  }, []);

  // Auto-slide with simultaneous continuous zoom-in & edge-to-edge slide
  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setSlideState((prev) => ({
        index: (prev.index + 1) % HERO_SLIDES.length,
        direction: 1,
      }));
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion]);

  const currentSlide = HERO_SLIDES[activeIndex];

  useEffect(() => {
    trackHeroSlideImpression(currentSlide.id, currentSlide.headline);
  }, [currentSlide.id, currentSlide.headline]);

  const goPrev = () => {
    setSlideState((prev) => ({
      index: (prev.index - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
      direction: -1,
    }));
  };

  const goNext = () => {
    setSlideState((prev) => ({
      index: (prev.index + 1) % HERO_SLIDES.length,
      direction: 1,
    }));
  };

  const goToIndex = (idx: number) => {
    setSlideState((prev) => ({
      index: idx,
      direction: idx >= prev.index ? 1 : -1,
    }));
  };

  return (
    <section
      aria-label="Featured Kitchen Collection"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden border-b border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B]"
    >
      {/* Full-Width Hero Slider (previous slide stays anchored underneath so zero dark/white gap ever appears) */}
      <div className="relative min-h-[340px] sm:h-[450px] lg:h-[520px] w-full overflow-hidden bg-[#FAF9F6] dark:bg-[#071A1B]">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={currentSlide.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.25 },
            }}
            className="absolute inset-0 will-change-transform"
          >
            <motion.img
              key={`zoom-${currentSlide.id}`}
              src={currentSlide.image}
              alt={currentSlide.headline}
              referrerPolicy="no-referrer"
              decoding="async"
              fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
              initial={prefersReducedMotion ? { scale: 1 } : { scale: 1 }}
              animate={prefersReducedMotion ? { scale: 1 } : { scale: 1.08 }}
              transition={{ duration: 3.0, ease: 'easeOut' }}
              className="h-full w-full object-cover brightness-[1.03] dark:brightness-95 will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#FAF9F6]/94 via-[#FAF9F6]/70 to-transparent dark:from-[#071A1B]/90 dark:via-[#071A1B]/60 dark:to-[#071A1B]/25" />
          </motion.div>
        </AnimatePresence>

        {/* Overlay Editorial Copy & Single Synchronized Slide Actions */}
        <div className="relative z-10 mx-auto flex min-h-[340px] sm:h-full max-w-7xl flex-col justify-center px-4 pt-5 pb-14 sm:py-0 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0.4, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#C2410C] dark:text-[#F59E0B]">
                {currentSlide.kicker}
              </p>
              <h1
                className="font-display mt-2 text-2xl font-bold leading-[1.14] tracking-tight text-[#112425] dark:text-white sm:text-4xl lg:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                {currentSlide.headline}
              </h1>
              <p className="mt-2.5 max-w-xl text-xs sm:text-base leading-relaxed text-[#112425]/85 dark:text-white/85 line-clamp-2 sm:line-clamp-none font-medium dark:font-normal">
                {currentSlide.subtext}
              </p>

                <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      trackClick('hero_cta', { label: 'Shop Kitchen Collection' });
                      onExploreCatalog();
                    }}
                    className="min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta-cta px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md transition hover:brightness-105 active:scale-[0.98] whitespace-nowrap"
                  >
                    <span>Shop Kitchen Collection</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackClick('hero_category', { label: currentSlide.category });
                      onSelectCategory(currentSlide.category);
                    }}
                    className="min-h-[42px] sm:min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#0F3D3E]/25 dark:border-white/30 bg-white/85 dark:bg-white/12 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0F3D3E] dark:text-white backdrop-blur-sm transition hover:bg-white dark:hover:bg-white/20 whitespace-nowrap shadow-xs"
                  >
                    {currentSlide.category}
                  </button>

                  <a
                    href={buildWhatsAppUrl(
                      'Assalam-o-Alaikum OZAAS! I would like to explore your kitchenware collection.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick('whatsapp', { label: 'Hero WhatsApp' })}
                    className="hidden sm:inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#15803D]/25 dark:border-white/25 bg-[#15803D] dark:bg-[#15803D]/85 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:brightness-110 whitespace-nowrap shadow-xs"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </motion.div>
          </div>
        </div>

        {/* Slide Arrows & Progress Bars */}
        <div className="absolute inset-x-0 bottom-3.5 sm:bottom-4 z-10 mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
            {HERO_SLIDES.map((slide, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Go to slide ${idx + 1}`}
                  onClick={() => goToIndex(idx)}
                  className="py-2 focus:outline-none"
                >
                  <span
                    className={`block h-1.5 rounded-full transition-all duration-300 ${
                      active
                        ? 'w-8 bg-[#E05A36] dark:bg-[#F59E0B]'
                        : 'w-3 bg-[#0F3D3E]/25 hover:bg-[#0F3D3E]/50 dark:bg-white/45 dark:hover:bg-white/75'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous hero slide"
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-gray-200/90 dark:border-white/25 bg-white/85 dark:bg-black/35 text-[#112425] dark:text-white backdrop-blur-sm shadow-xs transition hover:bg-white dark:hover:bg-black/55 active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next hero slide"
              className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-gray-200/90 dark:border-white/25 bg-white/85 dark:bg-black/35 text-[#112425] dark:text-white backdrop-blur-sm shadow-xs transition hover:bg-white dark:hover:bg-black/55 active:scale-95"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Karachi Trust Strip below Hero */}
      <div id="karachi-cod" className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        <div className="grid grid-cols-1 divide-y divide-gray-200 dark:divide-white/10 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-5 sm:py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F3D3E]/8 dark:bg-white/10 text-[#0F3D3E] dark:text-[#5EEAD4]">
              <Truck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#112425] dark:text-[#FAF9F6]">
                All-Pakistan &amp; Worldwide Delivery
              </p>
              <p className="text-[11px] sm:text-xs text-gray-500 dark:text-[#FAF9F6]/65 truncate">
                Dispatched daily from our Sector 7D/1 North Karachi hub
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-4 py-3 sm:px-5 sm:py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E05A36]/10 dark:bg-[#E05A36]/20 text-[#E05A36] dark:text-[#FDBA74]">
              <Banknote className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#112425] dark:text-[#FAF9F6]">
                Cash on Delivery &amp; Global Shipping
              </p>
              <p className="text-[11px] sm:text-xs text-gray-500 dark:text-[#FAF9F6]/65 truncate">
                Nationwide COD across Pakistan · Worldwide express parcels
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-4 py-3 sm:px-5 sm:py-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#16A34A]/10 dark:bg-[#16A34A]/20 text-[#15803D] dark:text-[#4ADE80]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#112425] dark:text-[#FAF9F6]">
                100% Original Products
              </p>
              <p className="text-[11px] sm:text-xs text-gray-500 dark:text-[#FAF9F6]/65 truncate">
                Inspected &amp; securely packed before dispatch
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
