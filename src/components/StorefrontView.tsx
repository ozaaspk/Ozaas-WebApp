import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PRODUCT_CATEGORIES } from '../data/initialCatalog';
import { Product, ProductCategory } from '../types/store';
import { HeroSection } from './HeroSection';
import { ProductCard } from './ProductCard';
import { PWAInstallButton } from './PWAControls';
import { trackClick } from '../utils/analytics';
import { scrollToSectionSafely } from '../utils/scroll';

interface StorefrontViewProps {
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, sourceEl?: HTMLElement | null) => void;
}

const REVIEWS = [
  {
    name: 'Hina Farooq',
    area: 'Gulshan-e-Iqbal, Karachi',
    product: '1.0L Golden Daisy Vacuum Flask',
    quote:
      'Ordered in the morning and received safely the same day. Keeps chai piping hot from morning breakfast through evening guests.',
  },
  {
    name: 'Kamran Qureshi',
    area: 'DHA Phase 5, Lahore',
    product: '4-Piece Natural Wooden Spoon Set',
    quote:
      'Delivered to Lahore in two days well packed. Solid smooth wood with zero rough edges—we switched all our non-stick pots to these spoons.',
  },
  {
    name: 'Nadia Mansoor',
    area: 'F-7 Sector, Islamabad',
    product: '6-Piece Mirror Table Spoon Set',
    quote:
      'Heavy-gauge stainless steel with an authentic mirror finish. Paid Cash on Delivery right at our Islamabad doorstep.',
  },
];

const gridSlideVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 22 : -22,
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

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  searchInputRef,
  onSelectProduct,
  onQuickAdd,
}) => {
  const { products } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const catalogRef = useRef<HTMLElement>(null);
  const categoryStripRef = useRef<HTMLDivElement>(null);
  const categoryBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const selectCategoryAnimated = (category: 'All' | ProductCategory) => {
    if (category === selectedCategory) return;
    const prevIdx = PRODUCT_CATEGORIES.indexOf(selectedCategory);
    const nextIdx = PRODUCT_CATEGORIES.indexOf(category);
    setSlideDirection(nextIdx >= prevIdx ? 1 : -1);
    setSelectedCategory(category);
    trackClick('category_tab', { label: category });
  };

  const scrollToCatalog = (category?: 'All' | ProductCategory) => {
    if (category) {
      selectCategoryAnimated(category);
    }
    scrollToSectionSafely('catalog');
  };

  // Smoothly auto-center active category button strictly inside its horizontal strip
  useEffect(() => {
    const strip = categoryStripRef.current;
    const activeBtn = categoryBtnRefs.current[selectedCategory];
    if (activeBtn && strip && strip.scrollWidth > strip.clientWidth + 2) {
      const targetLeft =
        activeBtn.offsetLeft - strip.clientWidth / 2 + activeBtn.clientWidth / 2;
      strip.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
    }
  }, [selectedCategory]);

  const activeCategoryIndex = PRODUCT_CATEGORIES.indexOf(selectedCategory);

  const stepCategory = (delta: -1 | 1) => {
    const nextIdx =
      (activeCategoryIndex + delta + PRODUCT_CATEGORIES.length) %
      PRODUCT_CATEGORIES.length;
    setSlideDirection(delta);
    setSelectedCategory(PRODUCT_CATEGORIES[nextIdx]);
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: products.length };
    for (const item of products) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    if (sortOrder === 'price-asc') {
      return [...list].sort((a, b) => a.pricePkr - b.pricePkr);
    }
    if (sortOrder === 'price-desc') {
      return [...list].sort((a, b) => b.pricePkr - a.pricePkr);
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortOrder]);

  const groupedByCategory = useMemo(() => {
    const order = PRODUCT_CATEGORIES.filter(
      (c): c is ProductCategory => c !== 'All'
    );
    return order
      .map((category) => ({
        category,
        items: filteredProducts.filter((p) => p.category === category),
      }))
      .filter((group) => group.items.length > 0);
  }, [filteredProducts]);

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
        className="scroll-mt-2 md:scroll-mt-20 mx-auto max-w-7xl px-3 sm:px-6 py-7 md:py-12 lg:px-8"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between px-1 sm:px-0">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
              Direct Storefront
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl">
              Curated Kitchen &amp; Table Essentials
            </h2>
          </div>

          {/* Search, Sort & Live Active Category Counter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-[#FAF9F6]/50" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search flasks, wood spoons, cutlery..."
                aria-label="Search kitchenware products"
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
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>

              <div className="hidden sm:flex items-baseline gap-1.5 pl-1 whitespace-nowrap">
                <span className="text-sm font-bold text-[#112425] dark:text-[#FAF9F6]">
                  {selectedCategory === 'All' ? 'All Items' : selectedCategory}
                </span>
                <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/60">
                  ({filteredProducts.length})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Animated Category Carousel Bar (< Arrows + Sliding Highlight + Auto-Center) */}
        <div className="mt-5 flex items-center gap-2 px-1 sm:px-0">
          <button
            type="button"
            onClick={() => stepCategory(-1)}
            aria-label="Previous category"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425] dark:text-[#FAF9F6] shadow-xs transition hover:border-[#0F3D3E]/40 hover:bg-gray-50 dark:hover:bg-white/10 active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            ref={categoryStripRef}
            role="tablist"
            aria-label="Filter by product category"
            className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto py-1"
          >
            {PRODUCT_CATEGORIES.map((category) => {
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
                  whileTap={{ scale: 0.96 }}
                  onClick={() => selectCategoryAnimated(category)}
                  className={`relative min-h-[42px] shrink-0 md:shrink md:flex-1 inline-flex items-center justify-center rounded-xl px-4 md:px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-200 ${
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
                        stiffness: 340,
                        damping: 28,
                        mass: 0.8,
                      }}
                      className="absolute inset-0 rounded-xl bg-terracotta-cta shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center justify-center gap-1.5">
                    <span>{displayLabel}</span>
                    <span
                      className={`font-mono-num text-[11px] transition-colors duration-200 ${
                        isActive
                          ? 'text-white/90'
                          : 'text-gray-400 dark:text-[#FAF9F6]/50'
                      }`}
                    >
                      ({categoryCounts[category] || 0})
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => stepCategory(1)}
            aria-label="Next category"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425] dark:text-[#FAF9F6] shadow-xs transition hover:border-[#0F3D3E]/40 hover:bg-gray-50 dark:hover:bg-white/10 active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Animated Product Grid with Department Separators & Bottom-to-Top Scroll Reveal */}
        {filteredProducts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-10 text-center">
            <p className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
              No matching kitchenware found
            </p>
            <p className="mt-1 text-sm text-gray-500 dark:text-[#FAF9F6]/65">
              Try clearing your search or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                selectCategoryAnimated('All');
              }}
              className="mt-4 min-h-[44px] rounded-xl bg-emerald-luxury px-5 py-2.5 text-sm font-semibold text-white"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
            <motion.div
              key={`${selectedCategory}-${sortOrder}`}
              custom={slideDirection}
              variants={gridSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 sm:mt-8"
            >
              {selectedCategory === 'All' ? (
                <div className="space-y-10 sm:space-y-12">
                  {groupedByCategory.map((group, groupIndex) => (
                    <div key={group.category}>
                      {/* Editorial Category Separator: Title + Hairline Divider */}
                      <div className="mb-4 sm:mb-5 flex items-center gap-3 sm:gap-4 px-1 sm:px-0">
                        <div className="flex items-baseline gap-2 sm:gap-2.5 shrink-0">
                          <span className="font-mono-num text-xs font-bold tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
                            0{groupIndex + 1}
                          </span>
                          <h3 className="font-display text-lg sm:text-2xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {group.category}
                          </h3>
                          <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/55">
                            ({group.items.length})
                          </span>
                        </div>
                        <span
                          aria-hidden="true"
                          className="h-px flex-1 bg-gradient-to-r from-gray-300 via-gray-200 to-transparent dark:from-white/25 dark:via-white/10 dark:to-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => selectCategoryAnimated(group.category)}
                          className="shrink-0 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline whitespace-nowrap"
                        >
                          View All →
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6">
                        {group.items.map((product, idx) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            index={idx}
                            onQuickView={onSelectProduct}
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
                        {selectedCategory}
                      </h3>
                      <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/55">
                        ({filteredProducts.length})
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="h-px flex-1 bg-gradient-to-r from-gray-300 via-gray-200 to-transparent dark:from-white/25 dark:via-white/10 dark:to-transparent"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4 sm:gap-6">
                    {filteredProducts.map((product, idx) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        index={idx}
                        onQuickView={onSelectProduct}
                        onAddToCart={onQuickAdd}
                      />
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </section>

      {/* Curated Collections Grid */}
      <section
        id="collections"
        className="scroll-mt-2 md:scroll-mt-20 border-t border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#0A2021] py-12 md:py-16 transition-colors duration-200"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
              Explore by Material
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl">
              Four Signature Departments
            </h2>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {(
              [
                {
                  cat: 'Vacuum Flasks',
                  subtitle: '1.0L glass refill floral thermal jugs',
                },
                {
                  cat: 'Wooden Kitchenware',
                  subtitle: 'Seasoned spoons, doi, palta & belan',
                },
                {
                  cat: 'Stainless Steel Cutlery',
                  subtitle: 'Mirror-finish forks, table & rice spoons',
                },
                {
                  cat: 'Glassware & Tools',
                  subtitle: 'Glazed tea mugs & heavy-base tawa pans',
                },
              ] as const
            ).map((dept, index) => (
              <button
                key={dept.cat}
                type="button"
                onClick={() => scrollToCatalog(dept.cat)}
                className="group flex flex-col justify-between rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D2728] p-4 sm:p-5 text-left transition-transform duration-150 hover:-translate-y-1 hover:border-[#0F3D3E]/30 dark:hover:border-white/25 hover:shadow-sm min-h-[132px] sm:min-h-[144px]"
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <span className="font-mono-num text-[11px] sm:text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/60">
                    0{index + 1} · {categoryCounts[dept.cat] || 0} items
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#0F3D3E] dark:text-[#5EEAD4] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <div className="mt-3 sm:mt-4">
                  <h3 className="font-display text-sm sm:text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    {dept.cat}
                  </h3>
                  <p className="mt-1 text-[11px] sm:text-xs text-gray-600 dark:text-[#FAF9F6]/70 line-clamp-2">
                    {dept.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Verified Nationwide Customer Reviews */}
      <section className="border-t border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] py-12 md:py-16 transition-colors duration-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
            Homes Using OZAAS
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl">
            Trusted Across Pakistan &amp; Beyond
          </h2>

          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
            {REVIEWS.map((review) => (
              <blockquote
                key={review.name}
                className="flex flex-col justify-between rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-6"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#F59E0B]" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star key={starIdx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
                    “{review.quote}”
                  </p>
                </div>

                <footer className="mt-5 border-t border-gray-100 dark:border-white/10 pt-4">
                  <p className="text-sm font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    {review.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                    {review.area} · {review.product}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};
