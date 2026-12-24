import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { LayoutGroup, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Ruler,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  PRODUCT_CATEGORIES,
  STOREFRONT_FILTERS,
} from '../data/initialCatalog';
import {
  Product,
  ProductSelection,
  StorefrontFilter,
} from '../types/store';
import { AnimatedNumber } from './AnimatedNumber';
import { FaqAccordionSection } from './FaqAccordionSection';
import { GlobalReviewsCarousel } from './GlobalReviewsCarousel';
import { HeroSection } from './HeroSection';
import { KitchenJournalSection } from './KitchenJournalSection';
import { ProductCard } from './ProductCard';
import { PWAInstallButton } from './PWAControls';
import { SizeGuideModal } from './SizeGuideModal';
import { ThermexLogo } from './ThermexLogo';
import { trackClick, trackSearchQuery } from '../utils/analytics';
import { preloadImages, preloadImagesQueued } from '../utils/imagePreload';
import { scrollToSectionSafely } from '../utils/scroll';

interface StorefrontViewProps {
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  onSelectProduct: (product: Product) => void;
  onQuickViewProduct?: (product: Product) => void;
  onQuickAdd: (
    product: Product,
    sourceEl?: HTMLElement | null,
    selection?: ProductSelection
  ) => void;
}

const STOREFRONT_NUMERIC_RE = /\b(11|4\.5|30|24|9|1|2|3|4|5)\b/g;

function renderTextWithCounting(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  STOREFRONT_NUMERIC_RE.lastIndex = 0;

  while ((match = STOREFRONT_NUMERIC_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[1];
    const decimals = token.includes('.') ? token.split('.')[1].length : 0;
    parts.push(
      <AnimatedNumber
        key={`sf-num-${match.index}-${token}`}
        value={Number(token)}
        decimals={decimals}
        useGrouping={false}
        durationMs={1750}
      />
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : text;
}

/**
 * Scroll a horizontal tab strip forward OR backward using bounding-rect deltas
 * (immune to offsetParent offsets) so the active button smoothly centers and
 * neighboring previous/next buttons remain visible in both directions.
 */
function centerTabInStrip(
  strip: HTMLElement | null,
  btn: HTMLElement | null
) {
  if (!strip || !btn) return;
  const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
  if (maxScroll <= 1) return;
  const stripRect = strip.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();
  const delta =
    btnRect.left + btnRect.width / 2 - (stripRect.left + stripRect.width / 2);
  const targetLeft = Math.max(0, Math.min(maxScroll, strip.scrollLeft + delta));
  strip.scrollTo({
    left: targetLeft,
    behavior: 'smooth',
  });
}

type FlaskSeriesFilter =
  | 'all'
  | 'Series MS'
  | 'Series SS'
  | 'Series CS'
  | 'Series SSD'
  | 'Mirror & Gold'
  | 'Plastic & Imported'
  | 'Series IMH'
  | 'Ibex & Day Night';

const FLASK_SERIES_TABS: { id: FlaskSeriesFilter; label: string }[] = [
  { id: 'all', label: 'All Flask Models' },
  { id: 'Series MS', label: 'Series MS & MSS (T1–T9)' },
  { id: 'Series SS', label: 'Series SS & SSS (T1–T9)' },
  { id: 'Series CS', label: 'Series CS (T1–T9)' },
  { id: 'Series SSD', label: 'Series SSD & SSDS (T1–T9)' },
  { id: 'Mirror & Gold', label: 'SSPG · SSPS · Gold · SSPD' },
  { id: 'Plastic & Imported', label: 'Plastic & 2 Ltr Imported' },
  { id: 'Series IMH', label: 'IMH Simple & Deluxe' },
  { id: 'Ibex & Day Night', label: 'Ibex & Day Night' },
];

function matchesFlaskSeries(product: Product, filter: FlaskSeriesFilter): boolean {
  if (filter === 'all') return true;
  const s = product.series || '';
  if (filter === 'Series MS') {
    return s === 'Series MS' || s === 'Series MSS';
  }
  if (filter === 'Series SS') {
    return s === 'Series SS' || s === 'Series SSS';
  }
  if (filter === 'Series SSD') {
    return s === 'Series SSD' || s === 'Series SSDS';
  }
  if (filter === 'Mirror & Gold') {
    return (
      s === 'Series SSPG' ||
      s === 'Series SSPS' ||
      s === 'Series Gold' ||
      s === 'Series SSPD'
    );
  }
  if (filter === 'Plastic & Imported') {
    return s === 'Plastic Body' || s === 'Imported Series';
  }
  if (filter === 'Series IMH') {
    return s === 'Series IMH Simple' || s === 'Series IMH Deluxe FP';
  }
  if (filter === 'Ibex & Day Night') {
    return s === 'Series Ibex' || s === 'Series Day Night';
  }
  return s === filter;
}

interface FlaskSeriesFilterBarProps {
  activeSeries: FlaskSeriesFilter;
  onSelectSeries: (series: FlaskSeriesFilter) => void;
  layoutId: string;
  className?: string;
}

const FlaskSeriesFilterBar: React.FC<FlaskSeriesFilterBarProps> = ({
  activeSeries,
  onSelectSeries,
  layoutId,
  className = '',
}) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      centerTabInStrip(stripRef.current, btnRefs.current[activeSeries]);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [activeSeries]);

  const activeIdx = FLASK_SERIES_TABS.findIndex((t) => t.id === activeSeries);

  const stepSeries = (delta: -1 | 1) => {
    const safeIdx = activeIdx >= 0 ? activeIdx : 0;
    const nextIdx =
      (safeIdx + delta + FLASK_SERIES_TABS.length) % FLASK_SERIES_TABS.length;
    onSelectSeries(FLASK_SERIES_TABS[nextIdx].id);
  };

  return (
    <div
      className={`flex flex-col gap-2.5 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] px-3 py-3 sm:px-3.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2C4D9E] dark:text-[#93C5FD]">
            Flask Series
          </span>
          {activeSeries !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectSeries('all')}
              className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-[#E05A36] dark:text-[#F59E0B] hover:underline"
            >
              Reset
            </button>
          )}
        </div>
        <span className="font-mono-num text-[11px] font-semibold text-gray-400 dark:text-[#FAF9F6]/50">
          <AnimatedNumber value={activeIdx + 1} useGrouping={false} durationMs={400} /> /{' '}
          <AnimatedNumber
            value={FLASK_SERIES_TABS.length}
            useGrouping={false}
            durationMs={400}
          />
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => stepSeries(-1)}
          aria-label="Previous flask series"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6] shadow-xs hover:border-[#2C4D9E]/45 hover:bg-gray-50 dark:hover:bg-white/10"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <LayoutGroup id={layoutId}>
          <div
            ref={stripRef}
            role="tablist"
            aria-label="Filter Thermex vacuum flasks by series"
            className="relative no-scrollbar flex flex-1 items-center gap-1.5 sm:gap-2 overflow-x-auto py-0.5"
          >
            {FLASK_SERIES_TABS.map((sub) => {
              const active = activeSeries === sub.id;
              return (
                <motion.button
                  key={sub.id}
                  ref={(el) => {
                    btnRefs.current[sub.id] = el;
                  }}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onSelectSeries(sub.id)}
                  className={`relative min-h-[38px] shrink-0 inline-flex items-center justify-center rounded-xl px-3 sm:px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-300 ${
                    active
                      ? 'text-white'
                      : 'border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6]/85 hover:border-[#2C4D9E]/45'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={layoutId}
                      transition={{
                        type: 'spring',
                        stiffness: 175,
                        damping: 24,
                        mass: 1.05,
                      }}
                      className="absolute inset-0 rounded-xl bg-[#2C4D9E] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{sub.label}</span>
                </motion.button>
              );
            })}
          </div>
        </LayoutGroup>

        <button
          type="button"
          onClick={() => stepSeries(1)}
          aria-label="Next flask series"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6] shadow-xs hover:border-[#2C4D9E]/45 hover:bg-gray-50 dark:hover:bg-white/10"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  searchInputRef,
  onSelectProduct,
  onQuickViewProduct,
  onQuickAdd,
}) => {
  const handleGridQuickView = onQuickViewProduct ?? onSelectProduct;
  const { products } = useStore();
  const [selectedCategory, setSelectedCategory] =
    useState<StorefrontFilter>('All');
  const [flaskSeriesFilter, setFlaskSeriesFilter] =
    useState<FlaskSeriesFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [sortOrder, setSortOrder] = useState<
    'featured' | 'price-asc' | 'price-desc'
  >('featured');
  const [progressiveLimit, setProgressiveLimit] = useState<number>(16);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const catalogRef = useRef<HTMLElement>(null);
  const categoryStripRef = useRef<HTMLDivElement>(null);
  const categoryBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!products.length) return;

    const collectProductUrls = (p: Product): (string | undefined)[] => {
      const urls: (string | undefined)[] = [p.image];
      p.colors?.forEach((c) => urls.push(c.image));
      p.sizes?.forEach((s) => {
        if (s.image) urls.push(s.image);
        if (s.colorImages) {
          Object.values(s.colorImages).forEach((u) => urls.push(u));
        }
      });
      return urls;
    };

    // Immediately warm first 12 products' cover images AND all color finishes
    const firstFoldUrls: (string | undefined)[] = [];
    products.slice(0, 12).forEach((p) => {
      firstFoldUrls.push(...collectProductUrls(p));
    });
    preloadImages(firstFoldUrls, true);

    // Warm remaining covers first, then all remaining sibling colors in background
    let cancelQueue: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      const restCovers = products.slice(12).map((p) => p.image);
      const restVariants: (string | undefined)[] = [];
      products.slice(12).forEach((p) => {
        restVariants.push(...collectProductUrls(p));
      });
      cancelQueue = preloadImagesQueued([...restCovers, ...restVariants], 10);
    }, 120);

    return () => {
      window.clearTimeout(timer);
      cancelQueue?.();
    };
  }, [products]);

  useEffect(() => {
    const clean = deferredSearchQuery.trim();
    if (clean.length < 2) return;
    const timer = window.setTimeout(() => {
      trackSearchQuery(clean);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [deferredSearchQuery]);

  const selectCategoryAnimated = useCallback(
    (category: StorefrontFilter) => {
      if (category === selectedCategory) return;
      setSelectedCategory(category);
      if (category !== 'Vacuum Flasks' && category !== 'All') {
        setFlaskSeriesFilter('all');
      }
      trackClick('category_tab', { label: category });
    },
    [selectedCategory]
  );

  const selectFlaskSeriesAnimated = useCallback((series: FlaskSeriesFilter) => {
    setFlaskSeriesFilter(series);
    trackClick('flask_series_tab', { label: series });
  }, []);

  const scrollToCatalog = (category?: StorefrontFilter) => {
    if (category) {
      selectCategoryAnimated(category);
    }
    scrollToSectionSafely('catalog');
  };

  // Bidirectional smooth centering (forward AND reverse) on category change
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      centerTabInStrip(
        categoryStripRef.current,
        categoryBtnRefs.current[selectedCategory]
      );
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [selectedCategory]);

  const activeCategoryIndex = STOREFRONT_FILTERS.indexOf(selectedCategory);

  const stepCategory = (delta: -1 | 1) => {
    const nextIdx =
      (activeCategoryIndex + delta + STOREFRONT_FILTERS.length) %
      STOREFRONT_FILTERS.length;
    selectCategoryAnimated(STOREFRONT_FILTERS[nextIdx]);
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: products.length,
    };
    for (const item of products) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' ? true : item.category === selectedCategory;

      const matchesSeries =
        item.category !== 'Vacuum Flasks' || flaskSeriesFilter === 'all'
          ? true
          : matchesFlaskSeries(item, flaskSeriesFilter);

      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.brand || '').toLowerCase().includes(query) ||
        (item.series || '').toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        (item.colors?.some(
          (c) =>
            c.name.toLowerCase().includes(query) ||
            (c.modelCode || '').toLowerCase().includes(query)
        ) ??
          false) ||
        (item.sizes?.some((s) => s.label.toLowerCase().includes(query)) ?? false);

      return matchesCategory && matchesSeries && matchesSearch;
    });

    if (sortOrder === 'price-asc') {
      return [...list].sort((a, b) => a.pricePkr - b.pricePkr);
    }
    if (sortOrder === 'price-desc') {
      return [...list].sort((a, b) => b.pricePkr - a.pricePkr);
    }
    return list;
  }, [products, selectedCategory, flaskSeriesFilter, deferredSearchQuery, sortOrder]);

  const departmentGroups = useMemo(() => {
    return PRODUCT_CATEGORIES.map((category) => {
      const items = filteredProducts.filter((p) => p.category === category);
      const seriesMap = new Map<string, Product[]>();
      for (const item of items) {
        const key = item.series || 'Other Models';
        const existing = seriesMap.get(key) || [];
        existing.push(item);
        seriesMap.set(key, existing);
      }
      return {
        category,
        items,
        seriesGroups: Array.from(seriesMap.entries()).map(([series, sItems]) => ({
          series,
          items: sItems,
        })),
      };
    }).filter((group) => group.items.length > 0);
  }, [filteredProducts]);

  const isProgressiveAllView =
    selectedCategory === 'All' &&
    !deferredSearchQuery.trim() &&
    sortOrder === 'featured';

  useEffect(() => {
    if (!isProgressiveAllView) return;
    if (progressiveLimit >= filteredProducts.length) return;
    const timer = window.setTimeout(() => {
      setProgressiveLimit((prev) =>
        Math.min(filteredProducts.length, Math.max(prev, 32))
      );
    }, 260);
    return () => window.clearTimeout(timer);
  }, [isProgressiveAllView, progressiveLimit, filteredProducts.length]);

  useEffect(() => {
    if (!isProgressiveAllView) return;
    if (progressiveLimit >= filteredProducts.length) return;
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') {
      setProgressiveLimit(filteredProducts.length);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setProgressiveLimit((prev) =>
            Math.min(filteredProducts.length, prev + 28)
          );
        }
      },
      { rootMargin: '1100px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isProgressiveAllView, progressiveLimit, filteredProducts.length]);

  const visibleDepartmentGroups = useMemo(() => {
    if (!isProgressiveAllView || progressiveLimit >= filteredProducts.length) {
      return departmentGroups;
    }
    let remaining = progressiveLimit;
    const result: typeof departmentGroups = [];

    for (const group of departmentGroups) {
      if (remaining <= 0) break;
      const slicedItems = group.items.slice(0, remaining);
      const slicedSeriesGroups: typeof group.seriesGroups = [];
      let seriesRemaining = slicedItems.length;

      for (const sg of group.seriesGroups) {
        if (seriesRemaining <= 0) break;
        const sgSlice = sg.items.slice(0, seriesRemaining);
        slicedSeriesGroups.push({
          series: sg.series,
          items: sgSlice,
        });
        seriesRemaining -= sgSlice.length;
      }

      result.push({
        category: group.category,
        items: slicedItems,
        seriesGroups: slicedSeriesGroups,
        totalCount: group.items.length,
      } as typeof group & { totalCount?: number });

      remaining -= slicedItems.length;
    }
    return result;
  }, [departmentGroups, isProgressiveAllView, progressiveLimit, filteredProducts.length]);

  const vacuumFlaskSeriesGroups = useMemo(() => {
    return departmentGroups
      .filter((g) => g.category === 'Vacuum Flasks')
      .flatMap((g) => g.seriesGroups);
  }, [departmentGroups]);

  return (
    <main>
      <HeroSection
        onExploreCatalog={() => scrollToCatalog()}
        onSelectCategory={(cat) => scrollToCatalog(cat)}
      />

      {/* Mobile PWA Install Banner */}
      <div className="sm:hidden mx-auto max-w-7xl px-4 pt-3">
        <PWAInstallButton variant="drawer" />
      </div>

      {/* Main Product Catalog Section */}
      <section
        id="catalog"
        ref={catalogRef}
        className="scroll-mt-2 md:scroll-mt-20 mx-auto max-w-7xl px-2.5 sm:px-6 py-5 md:py-12 lg:px-8"
      >
        {/* Official Thermex Store Heading + Logo */}
        <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-end md:justify-between px-0.5 sm:px-0">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 min-w-0">
            <div className="text-[#112425] dark:text-[#FAF9F6] shrink-0">
              <ThermexLogo variant="full" />
            </div>
            <span
              aria-hidden="true"
              className="hidden sm:block h-10 w-px bg-gray-200 dark:bg-white/15"
            />
            <div className="min-w-0 flex-1 sm:flex-initial">
              <p className="text-[9px] min-[380px]:text-[9.5px] sm:text-xs font-semibold uppercase tracking-[0.04em] sm:tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B] whitespace-nowrap">
                Official Authorized Store ·{' '}
                <AnimatedNumber value={products.length} durationMs={1650} /> Models
              </p>
              <h2 className="font-display mt-0.5 sm:mt-1 text-xl sm:text-3xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Thermal Kitchenware Collection
              </h2>
            </div>
          </div>

          {/* Search, Sort & Live Counter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-[#FAF9F6]/50" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search model (T1, IMH100, TC001, D450), color..."
                aria-label="Search Thermex models and products"
                className="min-h-[44px] w-full rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] pr-9 pl-10 text-sm text-[#112425] dark:text-[#FAF9F6] placeholder:text-gray-400 dark:placeholder:text-[#FAF9F6]/45 focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-600 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="relative flex items-center flex-1 sm:flex-initial">
                <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-4 w-4 text-gray-400 dark:text-[#FAF9F6]/50" />
                <select
                  value={sortOrder}
                  onChange={(e) =>
                    setSortOrder(
                      e.target.value as 'featured' | 'price-asc' | 'price-desc'
                    )
                  }
                  aria-label="Sort products"
                  className="min-h-[44px] w-full sm:w-auto rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] pr-4 pl-9 text-sm font-medium text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                >
                  <option value="featured">Sort: Catalogue Order</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#0F3D3E]/25 dark:border-[#F59E0B]/30 bg-[#0F3D3E]/5 dark:bg-[#F59E0B]/10 px-3 py-2 text-xs sm:text-sm font-semibold text-[#0F3D3E] dark:text-[#F59E0B] transition-colors hover:bg-[#0F3D3E]/10 dark:hover:bg-[#F59E0B]/20 whitespace-nowrap"
                >
                  <Ruler className="h-4 w-4 shrink-0" />
                  <span>Size Guide</span>
                </button>

                <div className="flex items-baseline gap-1.5 pl-1 whitespace-nowrap">
                  <span className="text-xs sm:text-sm font-bold text-[#112425] dark:text-[#FAF9F6]">
                    {selectedCategory === 'All' ? 'All Items' : selectedCategory}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/60">
                    (<AnimatedNumber value={filteredProducts.length} durationMs={1650} />)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs (Bidirectional Forward + Reverse Auto-Centering) */}
        <div className="mt-5 flex items-center gap-1.5 sm:gap-2 px-0.5 sm:px-0">
          <button
            type="button"
            onClick={() => stepCategory(-1)}
            aria-label="Previous category"
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425] dark:text-[#FAF9F6] shadow-xs hover:border-[#0F3D3E]/40 hover:bg-gray-50 dark:hover:bg-white/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <LayoutGroup id="ozaas-category-tabs">
            <div
              ref={categoryStripRef}
              role="tablist"
              aria-label="Filter by Thermex product department"
              className="relative no-scrollbar flex flex-1 items-center gap-1.5 sm:gap-2 overflow-x-auto py-1"
            >
              {STOREFRONT_FILTERS.map((category) => {
                const isActive = selectedCategory === category;
                const displayLabel = category === 'All' ? 'All Items' : category;
                return (
                  <motion.button
                    key={category}
                    ref={(el) => {
                      categoryBtnRefs.current[category] = el;
                    }}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => selectCategoryAnimated(category)}
                    className={`relative min-h-[40px] sm:min-h-[42px] shrink-0 lg:flex-1 inline-flex items-center justify-center rounded-xl px-3.5 sm:px-4 lg:px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-300 ${
                      isActive
                        ? 'text-white'
                        : 'border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425]/85 dark:text-[#FAF9F6]/85 hover:border-[#E05A36]/45 dark:hover:border-[#F59E0B]/45 hover:text-[#112425] dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="ozaas-active-category-tab"
                        transition={{
                          type: 'spring',
                          stiffness: 175,
                          damping: 24,
                          mass: 1.05,
                        }}
                        className="absolute inset-0 rounded-xl bg-terracotta-cta shadow-sm"
                      />
                    )}
                    <span className="relative z-10 flex items-center justify-center gap-1.5">
                      <span>{displayLabel}</span>
                      <span
                        className={`font-mono-num text-[11px] transition-colors duration-300 ${
                          isActive
                            ? 'text-white/90'
                            : 'text-gray-400 dark:text-[#FAF9F6]/50'
                        }`}
                      >
                        (<AnimatedNumber value={categoryCounts[category] || 0} durationMs={1650} />)
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>

          <button
            type="button"
            onClick={() => stepCategory(1)}
            aria-label="Next category"
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425] dark:text-[#FAF9F6] shadow-xs hover:border-[#0F3D3E]/40 hover:bg-gray-50 dark:hover:bg-white/10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Vacuum Flask Series Sub-Filter Strip with matching spring animation + prev/next arrows */}
        {selectedCategory === 'Vacuum Flasks' && (
          <FlaskSeriesFilterBar
            activeSeries={flaskSeriesFilter}
            onSelectSeries={selectFlaskSeriesAnimated}
            layoutId="ozaas-flask-series-top"
            className="mt-4"
          />
        )}

        {/* Model-by-Model Product Grid (Identical ordering on desktop & mobile: Coolers -> Hotpots -> Flasks -> Giftsets) */}
        {filteredProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-10 text-center">
            <p className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
              No matching Thermex models found
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-[#FAF9F6]/65">
              Try clearing your search or switching back to all models.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFlaskSeriesFilter('all');
                selectCategoryAnimated('All');
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-emerald-luxury px-5 py-2.5 text-sm font-semibold text-white"
            >
              Show All Thermex Models
            </button>
          </div>
        ) : (
          <div className="mt-4 sm:mt-8">
            {selectedCategory === 'All' ? (
              <div className="space-y-8 sm:space-y-14">
                {visibleDepartmentGroups.map((group, groupIndex) => {
                  const fullDeptCount =
                    categoryCounts[group.category] || group.items.length;
                  return (
                    <div
                      key={group.category}
                      className={groupIndex > 0 ? 'cv-auto' : undefined}
                    >
                      {/* Department Separator Banner */}
                      <div className="mb-5 sm:mb-6 flex items-center gap-3 sm:gap-4 rounded-2xl border border-gray-200 dark:border-white/12 bg-white dark:bg-[#0D2728] px-4 py-3.5 sm:px-5 shadow-xs">
                        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                          <span className="font-mono-num text-xs font-bold tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
                            <AnimatedNumber
                              value={groupIndex + 1}
                              padTo={2}
                              useGrouping={false}
                              durationMs={1500}
                            />
                          </span>
                          <div className="hidden sm:block text-[#112425] dark:text-[#FAF9F6]">
                            <ThermexLogo variant="badge" />
                          </div>
                          <h3 className="font-display text-lg sm:text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {group.category}
                          </h3>
                          <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/55">
                            (<AnimatedNumber value={fullDeptCount} durationMs={1650} />)
                          </span>
                        </div>
                        <span
                          aria-hidden="true"
                          className="h-px flex-1 bg-gradient-to-r from-gray-300 via-gray-200 to-transparent dark:from-white/25 dark:via-white/10 dark:to-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => selectCategoryAnimated(group.category)}
                          className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline whitespace-nowrap"
                        >
                          View All →
                        </button>
                      </div>

                      {/* Flask Series Sub-Filter Strip directly inside the Vacuum Flasks section */}
                      {group.category === 'Vacuum Flasks' && (
                        <FlaskSeriesFilterBar
                          activeSeries={flaskSeriesFilter}
                          onSelectSeries={selectFlaskSeriesAnimated}
                          layoutId="ozaas-flask-series-inline"
                          className="mb-5"
                        />
                      )}

                      {/* Inside Vacuum Flasks in Catalogue Order, keep crisp Series sub-headings */}
                      {group.category === 'Vacuum Flasks' && sortOrder === 'featured' ? (
                        <div className="space-y-8 sm:space-y-10">
                          {group.seriesGroups.map((sg, sIdx) => (
                            <div key={sg.series} className={sIdx > 0 ? 'cv-auto' : undefined}>
                              <div className="mb-3.5 flex items-center gap-3 px-1 sm:px-0">
                                <h4 className="font-display text-sm sm:text-base font-bold text-[#2C4D9E] dark:text-[#93C5FD] shrink-0">
                                  {sg.series}
                                </h4>
                                <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/55">
                                  (<AnimatedNumber value={sg.items.length} durationMs={1600} /> models)
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="h-px flex-1 bg-gradient-to-r from-gray-300 via-gray-200 to-transparent dark:from-white/20 dark:via-white/10 dark:to-transparent"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6">
                                {sg.items.map((product, idx) => (
                                  <ProductCard
                                    key={product.id}
                                    product={product}
                                    index={groupIndex === 0 && sIdx === 0 ? idx : 99}
                                    onQuickView={handleGridQuickView}
                                    onAddToCart={onQuickAdd}
                                  />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6">
                          {group.items.map((product, idx) => (
                            <ProductCard
                              key={product.id}
                              product={product}
                              index={groupIndex === 0 ? idx : 99}
                              onQuickView={handleGridQuickView}
                              onAddToCart={onQuickAdd}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {isProgressiveAllView && progressiveLimit < filteredProducts.length && (
                  <div
                    ref={loadMoreSentinelRef}
                    className="flex flex-col items-center justify-center gap-2 py-4"
                  >
                    <button
                      type="button"
                      onClick={() => setProgressiveLimit(filteredProducts.length)}
                      className="min-h-[42px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-5 py-2 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] shadow-xs hover:border-[#0F3D3E]/40"
                    >
                      Load All Remaining Models (
                      <AnimatedNumber
                        value={filteredProducts.length - progressiveLimit}
                        durationMs={1200}
                      />
                      )
                    </button>
                  </div>
                )}
              </div>
            ) : selectedCategory === 'Vacuum Flasks' && sortOrder === 'featured' ? (
              <div className="space-y-9 sm:space-y-11">
                {vacuumFlaskSeriesGroups.map((sg, sIdx) => (
                  <div key={sg.series} className={sIdx > 0 ? 'cv-auto' : undefined}>
                    <div className="mb-4 flex items-center gap-3 px-1 sm:px-0">
                      <h3 className="font-display text-base sm:text-xl font-bold text-[#112425] dark:text-[#FAF9F6] shrink-0">
                        {sg.series}
                      </h3>
                      <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/55">
                        (<AnimatedNumber value={sg.items.length} durationMs={1600} /> models)
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-px flex-1 bg-gradient-to-r from-gray-300 via-gray-200 to-transparent dark:from-white/25 dark:via-white/10 dark:to-transparent"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6">
                      {sg.items.map((product, idx) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          index={idx}
                          onQuickView={handleGridQuickView}
                          onAddToCart={onQuickAdd}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div className="mb-4 sm:mb-5 flex items-center gap-3 sm:gap-4 px-1 sm:px-0">
                  <div className="flex items-baseline gap-2 shrink-0">
                    <h3 className="font-display text-lg sm:text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                      {flaskSeriesFilter !== 'all'
                        ? `${selectedCategory} · ${flaskSeriesFilter}`
                        : selectedCategory}
                    </h3>
                    <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/55">
                      (<AnimatedNumber value={filteredProducts.length} durationMs={1650} />)
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-gradient-to-r from-gray-300 via-gray-200 to-transparent dark:from-white/25 dark:via-white/10 dark:to-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6">
                  {filteredProducts.map((product, idx) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      index={idx}
                      onQuickView={handleGridQuickView}
                      onAddToCart={onQuickAdd}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Four Thermex Signature Departments */}
      <section
        id="collections"
        className="scroll-mt-2 md:scroll-mt-20 border-t border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#0A2021] py-12 md:py-16 transition-colors duration-200"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
                Explore Categories
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl">
                Four Signature Departments
              </h2>
            </div>
            <div className="text-[#112425] dark:text-[#FAF9F6]">
              <ThermexLogo variant="full" />
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {(
              [
                {
                  cat: 'Water Coolers',
                  subtitle: 'TC001 (11 Ltr), TC002 (9 Ltr) & IMH5001 (4.5 Ltr) dispenser coolers',
                },
                {
                  cat: 'Insulated Hotpots',
                  subtitle: 'THP002 & THP001 Small, Medium, Large & 3-Piece nested sets',
                },
                {
                  cat: 'Vacuum Flasks',
                  subtitle: 'Series MS, SS, CS, SSD, SSPG, SSPS, Gold, IMH, Ibex & Day Night',
                },
                {
                  cat: 'Giftsets',
                  subtitle: 'TGS002 Vol:2 & TGS001 Vol:1 matching 4-Piece & 5-Piece gift boxes',
                },
              ] as const
            ).map((dept, index) => (
              <button
                key={dept.cat}
                type="button"
                onClick={() => scrollToCatalog(dept.cat)}
                className="group flex flex-col justify-between rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D2728] p-4 sm:p-5 text-left transition-transform duration-150 hover:-translate-y-1 hover:border-[#2C4D9E]/45 dark:hover:border-[#93C5FD]/40 hover:shadow-sm min-h-[144px]"
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <span className="font-mono-num text-[11px] sm:text-xs font-semibold text-[#2C4D9E] dark:text-[#93C5FD]">
                    <AnimatedNumber value={index + 1} padTo={2} useGrouping={false} durationMs={1500} /> ·{' '}
                    <AnimatedNumber value={categoryCounts[dept.cat] || 0} durationMs={1650} /> models
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#F04E23] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <div className="mt-3 sm:mt-4">
                  <h3 className="font-display text-sm sm:text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    {dept.cat}
                  </h3>
                  <p className="mt-1 text-[11px] sm:text-xs leading-snug text-gray-600 dark:text-[#FAF9F6]/70">
                    {renderTextWithCounting(dept.subtitle)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Buying & Care Overview Strip */}
      <section className="cv-auto border-t border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] py-12 md:py-16 transition-colors duration-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
              Thermex™ Buying &amp; Capacity Guide
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl">
              How to Choose the Right Thermal Kitchenware
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
              Practical capacity recommendations from our North Karachi dispatch
              specialists to keep tea piping hot or drinking water chilled for
              up to <AnimatedNumber value={24} durationMs={1600} /> hours.
            </p>
            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#0F3D3E]/25 dark:border-[#F59E0B]/30 bg-white dark:bg-[#0D2728] px-4 py-2 text-xs font-semibold text-[#0F3D3E] dark:text-[#F59E0B] shadow-xs transition-colors hover:bg-[#0F3D3E]/5 dark:hover:bg-[#F59E0B]/10"
            >
              <Ruler className="h-3.5 w-3.5" />
              <span>Launch Interactive Size &amp; Serving Finder</span>
            </button>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5">
              <h3 className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={1} useGrouping={false} durationMs={1500} />. Picking Water Cooler Capacity
              </h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                Choose the <strong>IMH5001 (<AnimatedNumber value={4.5} decimals={1} useGrouping={false} durationMs={1650} /> Ltr)</strong> for personal office
                desks or bedside use, <strong>TC002 (<AnimatedNumber value={9} useGrouping={false} durationMs={1650} /> Ltr)</strong> for
                everyday family dining tables, and <strong>TC001 (<AnimatedNumber value={11} useGrouping={false} durationMs={1650} /> Ltr)</strong>{' '}
                when hosting weekend gatherings or summer events.
              </p>
            </article>

            <article className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5">
              <h3 className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={2} useGrouping={false} durationMs={1500} />. Pre-Warming Flasks &amp; Hotpots
              </h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                Before pouring boiling chai into a double-wall glass refill
                flask, swirl a splash of hot water inside for <AnimatedNumber value={30} durationMs={1650} /> seconds and empty
                it. Pre-tempering cuts initial thermal shock and adds hours to
                heat retention.
              </p>
            </article>

            <article className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-5">
              <h3 className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={3} useGrouping={false} durationMs={1500} />. Glass Refill &amp; Gasket Care
              </h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                Clean stainless casseroles and vacuum carafes with mild warm
                dish soap and a soft sponge. Never drop ice cubes into an empty
                glass refill or soak mirror/copper shells in harsh bleach.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Modern Kitchen Recipes & Thermex Care Tips */}
      <KitchenJournalSection
        onSelectProduct={onSelectProduct}
        onQuickAdd={onQuickAdd}
      />

      {/* Global Customer Review & Unboxing Photo Carousel */}
      <GlobalReviewsCarousel onSelectProduct={onSelectProduct} />

      {/* Interactive FAQ Accordion (Cash on Delivery, Warranty & Product Care) */}
      <FaqAccordionSection />

      {/* Interactive Thermex Capacity & Serving Guide */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        initialCategory={
          selectedCategory === 'All' ? 'Insulated Hotpots' : selectedCategory
        }
        onClose={() => setIsSizeGuideOpen(false)}
        onApplyRecommendation={(category, searchTerm) => {
          setIsSizeGuideOpen(false);
          setSelectedCategory(category);
          setFlaskSeriesFilter('all');
          setSearchQuery(searchTerm || '');
          window.setTimeout(() => {
            scrollToSectionSafely('catalog');
          }, 80);
        }}
      />
    </main>
  );
};
