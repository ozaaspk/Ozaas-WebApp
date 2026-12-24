import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { ProductCategory } from '../types/store';
import { trackClick, trackHeroSlideImpression } from '../utils/analytics';
import { buildWhatsAppUrl } from '../utils/formatters';
import { preloadImage } from '../utils/imagePreload';
import { WhatsAppIcon } from './WhatsAppIcon';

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
    id: 'slide-coolers',
    image: '/assets/thermex/hero_wide_coolers_v2.jpg.webp',
    kicker: 'TC001 (11 Ltr) & TC002 (9 Ltr) · 24H Cold Retention',
    headline: 'Thermex™ Stainless, Copper & Mirror Water Coolers',
    subtext:
      'Heavy-duty insulated coolers in Series SS, CS, SSPS, SSPG & SSPD finishes with precision taps and tripod bases.',
    category: 'Water Coolers',
  },
  {
    id: 'slide-hotpots',
    image: '/assets/thermex/hero_wide_hotpots.jpg.webp',
    kicker: 'THP002 & THP001 · Small, Medium, Large & 3-Pcs Sets',
    headline: 'Insulated Casserole Hotpots for Piping-Hot Meals',
    subtext:
      'Lock in rotis, biryani, and curries with brushed steel, copper, mirror chrome, gold, and maple-leaf thermal casseroles.',
    category: 'Insulated Hotpots',
  },
  {
    id: 'slide-flasks',
    image: '/assets/thermex/hero_wide_flasks_v2.jpg.webp',
    kicker: 'OZAAS · Official Thermex™ Store · Pakistan & Worldwide',
    headline: 'Thermex™ Insulated Vacuum Flasks Built for Every Table',
    subtext:
      'Complete 2026 Thermex lineup across Series MS, SS, CS, SSD, SSPG, Gold, IMH & Ibex — every model T1 to T9 available in all finishes.',
    category: 'Vacuum Flasks',
  },
  {
    id: 'slide-giftsets',
    image: '/assets/thermex/hero_wide_giftsets.jpg.webp',
    kicker: 'TGS002 Vol:2 & TGS001 Vol:1 · 4-Piece & 5-Piece Sets',
    headline: 'Thermex™ Bridal & Family Matched Dining Giftsets',
    subtext:
      'Complete 9 Ltr and 11 Ltr Cooler + 3 Hotpots (+ 1 Ltr Thermos) gift boxes delivered with Cash on Delivery nationwide & worldwide.',
    category: 'Giftsets',
  },
];

const heroSlideMotionVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 18 : -18,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -18 : 18,
  }),
};

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreCatalog,
  onSelectCategory,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [direction, setDirection] = useState<number>(1);
  const [isPaused, setIsPaused] = useState(false);

  // Slide 1 is preloaded in <head>; warm & decode slides 2-4 immediately
  useEffect(() => {
    HERO_SLIDES.slice(1).forEach((slide) => {
      void preloadImage(slide.image, true);
    });
  }, []);

  useEffect(() => {
    if (isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReducedMotion]);

  const currentSlide = HERO_SLIDES[activeIndex];

  useEffect(() => {
    trackHeroSlideImpression(currentSlide.id, currentSlide.headline);
  }, [currentSlide.id, currentSlide.headline]);

  const goPrev = () => {
    setDirection(-1);
    setActiveIndex(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  };

  const goNext = () => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const goToIndex = (idx: number) => {
    if (idx === activeIndex) return;
    setDirection(idx > activeIndex ? 1 : -1);
    setActiveIndex(idx);
  };

  return (
    <section
      aria-label="Featured Thermex Collection"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden border-b border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] transition-colors duration-200"
    >
      {/* Full-Width Widescreen Hero Stage — 1920:720 Aspect-Matched Height + Zero Bottom/Top Product Cropping */}
      <div className="relative min-h-[380px] sm:h-[440px] md:h-[clamp(440px,38.5vw,650px)] w-full overflow-hidden bg-[#FAF9F6] dark:bg-[#071A1B]">
        <AnimatePresence initial={false} custom={direction} mode="sync">
          <motion.div
            key={currentSlide.id}
            custom={direction}
            variants={prefersReducedMotion ? undefined : heroSlideMotionVariants}
            initial={prefersReducedMotion ? { opacity: 1, x: 0 } : 'enter'}
            animate="center"
            exit={prefersReducedMotion ? { opacity: 0, x: 0 } : 'exit'}
            transition={{
              duration: prefersReducedMotion ? 0 : 1.0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-y-0 -inset-x-8 z-1 will-change-transform"
          >
            <div className="h-full w-full ozaas-hero-drift">
              <img
                src={currentSlide.image}
                alt={currentSlide.headline}
                referrerPolicy="no-referrer"
                decoding="async"
                fetchPriority={activeIndex === 0 ? 'high' : 'auto'}
                className="block h-full w-full object-cover object-[78%_bottom] sm:object-[68%_bottom] md:object-bottom select-none"
              />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Directional Contrast Scrim — Keeps left typography crisp without dimming right-side products */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-[#FAF9F6]/95 via-[#FAF9F6]/75 via-45% to-transparent dark:from-[#071A1B]/95 dark:via-[#071A1B]/78 dark:via-48% dark:to-[#071A1B]/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#FAF9F6]/70 via-transparent to-transparent dark:from-[#071A1B]/75 sm:hidden"
        />

        {/* Editorial Copy & Controls Overlay */}
        <div className="relative z-10 mx-auto flex min-h-[380px] sm:h-full max-w-7xl flex-col justify-center px-4 pt-6 pb-16 sm:py-0 sm:px-6 lg:px-8">
          <div className="max-w-[85%] sm:max-w-lg lg:max-w-xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentSlide.id}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#C2410C] dark:text-[#F59E0B]">
                  {currentSlide.kicker}
                </p>
                <h1
                  className="font-display mt-2 text-2xl font-bold leading-[1.12] tracking-tight text-[#112425] dark:text-white sm:text-4xl lg:text-[46px]"
                  style={{ textWrap: 'balance' }}
                >
                  {currentSlide.headline}
                </h1>
                <p className="mt-2.5 sm:mt-3.5 max-w-lg text-[11.5px] sm:text-base leading-relaxed text-[#112425]/85 dark:text-white/85 font-medium dark:font-normal">
                  {currentSlide.subtext}
                </p>

                <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      trackClick('hero_cta', { label: 'Shop Thermex Collection' });
                      onExploreCatalog();
                    }}
                    className="min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta-cta px-4 sm:px-6 py-2 text-xs sm:text-sm font-semibold text-white shadow-md transition hover:brightness-105 active:scale-[0.98] whitespace-nowrap"
                  >
                    <span>Shop Thermex Collection</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackClick('hero_category', { label: currentSlide.category });
                      onSelectCategory(currentSlide.category);
                    }}
                    className="min-h-[40px] sm:min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#0F3D3E]/25 dark:border-white/25 bg-white/90 dark:bg-[#0D2728]/90 backdrop-blur-sm px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F3D3E] dark:text-white transition hover:border-[#0F3D3E]/50 dark:hover:bg-white/15 whitespace-nowrap shadow-xs"
                  >
                    {currentSlide.category}
                  </button>

                  <a
                    href={buildWhatsAppUrl(
                      'Assalam-o-Alaikum OZAAS! I would like to explore your Thermex collection.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackClick('whatsapp', { label: 'Hero WhatsApp' })}
                    className="hidden sm:inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#15803D]/25 dark:border-white/20 bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 whitespace-nowrap shadow-xs"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom-Left Slide Indicators & Bottom-Right Prev/Next Arrows */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3.5 sm:bottom-5 z-20 mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div
              className="pointer-events-auto flex items-center gap-2 rounded-full bg-white/75 dark:bg-[#071A1B]/65 backdrop-blur-md px-3 py-1.5 border border-black/5 dark:border-white/10"
              role="tablist"
              aria-label="Hero slides"
            >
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
                    className="py-1 focus:outline-none"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        active
                          ? 'w-7 bg-[#E05A36] dark:bg-[#F59E0B]'
                          : 'w-2.5 bg-[#0F3D3E]/30 hover:bg-[#0F3D3E]/60 dark:bg-white/40 dark:hover:bg-white/75'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous hero slide"
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-black/10 dark:border-white/20 bg-white/85 dark:bg-[#071A1B]/75 backdrop-blur-md text-[#112425] dark:text-white shadow-sm transition hover:bg-white dark:hover:bg-[#0F3D3E] active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next hero slide"
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-black/10 dark:border-white/20 bg-white/85 dark:bg-[#071A1B]/75 backdrop-blur-md text-[#112425] dark:text-white shadow-sm transition hover:bg-white dark:hover:bg-[#0F3D3E] active:scale-95"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delivery Trust Strip below Hero */}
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
              <p className="text-[11px] sm:text-xs leading-snug text-gray-500 dark:text-[#FAF9F6]/65">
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
              <p className="text-[11px] sm:text-xs leading-snug text-gray-500 dark:text-[#FAF9F6]/65">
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
                100% Original Thermex™ Products
              </p>
              <p className="text-[11px] sm:text-xs leading-snug text-gray-500 dark:text-[#FAF9F6]/65">
                Inspected &amp; securely packed before dispatch
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
