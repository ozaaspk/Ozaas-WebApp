import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  MapPin,
  MessageSquarePlus,
  Star,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CustomerReview, Product, ProductCategory } from '../types/store';
import { AnimatedNumber } from './AnimatedNumber';
import { ReviewComposerModal } from './ReviewComposerModal';
import { trackClick } from '../utils/analytics';

interface GlobalReviewsCarouselProps {
  onSelectProduct: (product: Product) => void;
}

type ReviewDepartmentFilter = 'All' | ProductCategory;

const DEPARTMENT_TABS: ReviewDepartmentFilter[] = [
  'All',
  'Water Coolers',
  'Insulated Hotpots',
  'Vacuum Flasks',
  'Giftsets',
];

export const GlobalReviewsCarousel: React.FC<GlobalReviewsCarouselProps> = ({
  onSelectProduct,
}) => {
  const { products, reviews } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [departmentFilter, setDepartmentFilter] =
    useState<ReviewDepartmentFilter>('All');
  const [photosOnly, setPhotosOnly] = useState(false);
  const [lightboxState, setLightboxState] = useState<{
    review: CustomerReview;
    photoIdx: number;
  } | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({});

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const ratingBreakdown = useMemo(() => {
    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = total > 0 ? Number((sum / total).toFixed(1)) : 5.0;
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let photoCount = 0;
    for (const r of reviews) {
      const clamped = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[clamped] = (counts[clamped] || 0) + 1;
      if (r.photos && r.photos.length > 0) {
        photoCount += 1;
      }
    }
    return { total, avg, counts, photoCount };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((rev) => {
      if (photosOnly && (!rev.photos || rev.photos.length === 0)) {
        return false;
      }
      if (departmentFilter === 'All') return true;
      const prod = productMap.get(rev.productId);
      if (prod) return prod.category === departmentFilter;
      return rev.productTitle
        .toLowerCase()
        .includes(departmentFilter.toLowerCase().split(' ')[0]);
    });
  }, [reviews, photosOnly, departmentFilter, productMap]);

  useEffect(() => {
    setActiveIndex(0);
  }, [departmentFilter, photosOnly, reviews.length]);

  // Auto-advance quietly unless paused, modal open, or <= 1 item
  useEffect(() => {
    if (
      isPaused ||
      lightboxState ||
      isComposerOpen ||
      filteredReviews.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % filteredReviews.length);
    }, 5600);
    return () => window.clearInterval(timer);
  }, [isPaused, lightboxState, isComposerOpen, filteredReviews.length]);

  const handlePrev = () => {
    if (filteredReviews.length === 0) return;
    trackClick('reviews_carousel_prev');
    setActiveIndex(
      (prev) => (prev - 1 + filteredReviews.length) % filteredReviews.length
    );
  };

  const handleNext = () => {
    if (filteredReviews.length === 0) return;
    trackClick('reviews_carousel_next');
    setActiveIndex((prev) => (prev + 1) % filteredReviews.length);
  };

  const visibleCount = Math.min(3, filteredReviews.length);
  const orderedCards = useMemo(() => {
    const out: CustomerReview[] = [];
    for (let i = 0; i < visibleCount; i++) {
      out.push(filteredReviews[(activeIndex + i) % filteredReviews.length]);
    }
    return out;
  }, [activeIndex, visibleCount, filteredReviews]);

  return (
    <section
      id="reviews"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="cv-auto scroll-mt-16 border-t border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] py-12 md:py-16 transition-colors duration-200"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header + Verified Ratings Breakdown + Write Review Action */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_0.95fr] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
              Verified Customer Reviews &amp; Photo Uploads
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl [text-wrap:balance]">
              Customer Reviews &amp; Global Unboxings
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-gray-600 dark:text-[#FAF9F6]/75">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#112425] dark:text-[#FAF9F6]">
                <span className="inline-flex items-center gap-0.5 text-[#F59E0B]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </span>
                <span className="font-mono-num">
                  <AnimatedNumber
                    value={ratingBreakdown.avg}
                    decimals={1}
                    durationMs={1400}
                  />{' '}
                  /{' '}
                  <AnimatedNumber
                    value={5}
                    useGrouping={false}
                    durationMs={1200}
                  />
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 shrink-0 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                <span>
                  <AnimatedNumber
                    value={1480 + ratingBreakdown.total}
                    suffix="+"
                    durationMs={1700}
                  />{' '}
                  verified deliveries ·{' '}
                  <AnimatedNumber
                    value={ratingBreakdown.photoCount}
                    durationMs={1400}
                  />{' '}
                  photo reviews
                </span>
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  trackClick('open_review_composer');
                  setIsComposerOpen(true);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-terracotta-cta px-3.5 sm:px-4 py-2 text-[11.5px] sm:text-sm font-semibold text-white shadow-sm hover:brightness-105 whitespace-nowrap"
              >
                <MessageSquarePlus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Write a Review &amp; Upload Photo</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                aria-pressed={photosOnly}
                onClick={() => setPhotosOnly((v) => !v)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[11.5px] sm:text-xs font-semibold transition-all duration-300 whitespace-nowrap ${
                  photosOnly
                    ? 'border-[#0F3D3E] dark:border-[#5EEAD4] bg-[#0F3D3E] dark:bg-[#5EEAD4] text-white dark:text-[#071A1B]'
                    : 'border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425] dark:text-[#FAF9F6] hover:border-[#0F3D3E]/45'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                <span>With Photos Only ({ratingBreakdown.photoCount})</span>
              </motion.button>
            </div>
          </div>

          {/* 5★–1★ Rating Distribution Bars */}
          <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 shadow-xs">
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = ratingBreakdown.counts[stars] || 0;
                const pct =
                  ratingBreakdown.total > 0
                    ? Math.round((count / ratingBreakdown.total) * 100)
                    : 0;
                return (
                  <div key={stars} className="flex items-center gap-2.5 text-xs">
                    <span className="font-mono-num flex w-9 shrink-0 items-center justify-end gap-0.5 font-semibold text-[#112425] dark:text-[#FAF9F6]">
                      {stars}
                      <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" />
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#F59E0B] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono-num w-10 shrink-0 text-right text-[11px] font-medium text-gray-500 dark:text-[#FAF9F6]/65">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Department Filter Row & Prev/Next Controls */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label="Filter reviews by product category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {DEPARTMENT_TABS.map((dept) => {
              const active = departmentFilter === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDepartmentFilter(dept)}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#0F3D3E] dark:bg-[#5EEAD4] text-white dark:text-[#071A1B] shadow-xs'
                      : 'border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-gray-700 dark:text-[#FAF9F6]/80 hover:border-[#0F3D3E]/40'
                  }`}
                >
                  {dept}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span className="font-mono-num text-xs font-semibold text-gray-500 dark:text-[#FAF9F6]/60">
              <AnimatedNumber
                value={filteredReviews.length > 0 ? activeIndex + 1 : 0}
                padTo={2}
                useGrouping={false}
                durationMs={500}
              />{' '}
              /{' '}
              <AnimatedNumber
                value={filteredReviews.length}
                padTo={2}
                useGrouping={false}
                durationMs={500}
              />
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={filteredReviews.length <= 1}
                aria-label="Previous customer review"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425] dark:text-[#FAF9F6] shadow-xs hover:border-[#0F3D3E]/45 hover:bg-gray-50 dark:hover:bg-[#133638] disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={filteredReviews.length <= 1}
                aria-label="Next customer review"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] text-[#112425] dark:text-[#FAF9F6] shadow-xs hover:border-[#0F3D3E]/45 hover:bg-gray-50 dark:hover:bg-[#133638] disabled:opacity-45"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Review Cards */}
        {filteredReviews.length === 0 ? (
          <div className="mt-7 rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-8 text-center">
            <p className="font-display text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
              No reviews match this filter yet
            </p>
            <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-[#FAF9F6]/65">
              Be the first customer to upload an unboxing photo for{' '}
              {departmentFilter}.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDepartmentFilter('All');
                  setPhotosOnly(false);
                }}
                className="min-h-[40px] rounded-xl border border-gray-200 dark:border-white/15 px-4 py-2 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]"
              >
                Show All Reviews
              </button>
              <button
                type="button"
                onClick={() => setIsComposerOpen(true)}
                className="min-h-[40px] rounded-xl bg-terracotta-cta px-4 py-2 text-xs font-semibold text-white"
              >
                Write a Review
              </button>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${departmentFilter}-${photosOnly}-${activeIndex}`}
              initial={{ opacity: 0.45, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0.45, x: -16 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
            >
              {orderedCards.map((review, cardSlotIdx) => {
                const matchedProduct = productMap.get(review.productId);
                const primaryPhoto = review.photos?.[0] || matchedProduct?.image;
                const imgFailed = Boolean(failedPhotos[review.id]);
                const visibilityClass =
                  cardSlotIdx === 1
                    ? 'hidden md:flex'
                    : cardSlotIdx === 2
                    ? 'hidden lg:flex'
                    : 'flex';

                return (
                  <article
                    key={review.id}
                    className={`${visibilityClass} flex-col overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] shadow-xs transition hover:border-[#0F3D3E]/35 dark:hover:border-[#5EEAD4]/35`}
                  >
                    {/* 4:3 Customer Photo Frame */}
                    <button
                      type="button"
                      onClick={() => {
                        trackClick(`review_photo_zoom:${review.id}`);
                        setLightboxState({ review, photoIdx: 0 });
                      }}
                      aria-label={`Inspect unboxing photo from ${review.reviewerName}`}
                      className="group relative aspect-[4/3] w-full overflow-hidden bg-[#F1ECE2] dark:bg-[#092021] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D3E]"
                    >
                      {!imgFailed && primaryPhoto ? (
                        <img
                          src={primaryPhoto}
                          alt={`${review.reviewerName} review photo for ${review.productTitle}`}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedPhotos((prev) => ({
                              ...prev,
                              [review.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F3D3E]/15 via-[#FAF9F6] to-[#E05A36]/15 dark:from-[#0F3D3E]/40 dark:to-[#071A1B] p-4 text-center">
                          <Camera className="h-7 w-7 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                          <span className="text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                            {review.caption || review.productTitle}
                          </span>
                        </div>
                      )}

                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
                      />
                      <div className="absolute right-3 bottom-2.5 left-3 flex items-end justify-between gap-2 text-[11px] font-medium leading-snug text-white/95">
                        <span className="break-words">
                          {review.caption || `${review.location} · Verified Photo`}
                        </span>
                        <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-white/20 px-2 backdrop-blur-xs">
                          <Camera className="h-3 w-3" />
                          {review.photos && review.photos.length > 1 && (
                            <span className="font-mono-num text-[10px]">
                              {review.photos.length}
                            </span>
                          )}
                        </span>
                      </div>
                    </button>

                    {/* Review Body */}
                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div
                            className="flex items-center gap-0.5 text-[#F59E0B]"
                            aria-label={`${review.rating} out of 5 stars`}
                          >
                            {Array.from({ length: 5 }).map((_, starIdx) => (
                              <Star
                                key={starIdx}
                                className={`h-4 w-4 ${
                                  starIdx < review.rating
                                    ? 'fill-current'
                                    : 'text-gray-300 dark:text-white/20'
                                }`}
                              />
                            ))}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                              review.verifiedPurchase
                                ? 'text-[#15803D] dark:text-[#4ADE80]'
                                : 'text-[#0F3D3E] dark:text-[#5EEAD4]'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {review.verifiedPurchase
                                ? review.orderId
                                  ? `Verified Buyer · #${review.orderId}`
                                  : 'Verified Buyer'
                                : 'Verified Customer'}
                            </span>
                          </span>
                        </div>

                        <p className="mt-3 text-xs sm:text-sm leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
                          “{review.comment}”
                        </p>

                        {review.photos && review.photos.length > 1 && (
                          <div className="mt-3 flex items-center gap-2">
                            {review.photos.map((photoUrl, pIdx) => (
                              <button
                                key={`${review.id}-thumb-${pIdx}`}
                                type="button"
                                onClick={() =>
                                  setLightboxState({ review, photoIdx: pIdx })
                                }
                                aria-label={`View photo ${pIdx + 1} from ${review.reviewerName}`}
                                className="h-11 w-11 overflow-hidden rounded-lg border border-gray-200 dark:border-white/15 bg-[#FAF9F6] hover:border-[#E05A36]"
                              >
                                <img
                                  src={photoUrl}
                                  alt={`Customer upload ${pIdx + 1}`}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <footer className="mt-4 space-y-3 border-t border-gray-100 dark:border-white/10 pt-3.5">
                        <div>
                          <p className="text-sm font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {review.reviewerName}
                          </p>
                          <p className="mt-0.5 flex items-start gap-1.5 text-[11px] leading-snug text-gray-500 dark:text-[#FAF9F6]/65">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-[#E05A36] dark:text-[#F59E0B]" />
                            <span className="break-words">
                              {review.location} · {review.dateLabel}
                            </span>
                          </p>
                        </div>

                        {matchedProduct && (
                          <button
                            type="button"
                            onClick={() => {
                              trackClick(`review_shop_item:${matchedProduct.id}`);
                              onSelectProduct(matchedProduct);
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 py-2 text-left text-xs font-semibold leading-snug text-[#0F3D3E] dark:text-[#5EEAD4] hover:border-[#0F3D3E]/45"
                          >
                            <span className="break-words">
                              {review.productTitle}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" />
                          </button>
                        )}
                      </footer>
                    </div>
                  </article>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}

        {/* Dot Navigation Track */}
        {filteredReviews.length > 1 && (
          <div
            className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
            role="tablist"
            aria-label="Choose review slide"
          >
            {filteredReviews.slice(0, 12).map((rev, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={rev.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`View review from ${rev.reviewerName} in ${rev.location}`}
                  onClick={() => setActiveIndex(idx)}
                  className="flex h-8 items-center justify-center px-1 focus:outline-none"
                >
                  <span
                    className={`block h-2 rounded-full transition-all duration-300 ${
                      active
                        ? 'w-7 bg-[#E05A36] dark:bg-[#F59E0B]'
                        : 'w-2.5 bg-gray-300 hover:bg-gray-400 dark:bg-white/25 dark:hover:bg-white/45'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Unboxing Photo Lightbox */}
      {lightboxState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Unboxing photo by ${lightboxState.review.reviewerName}`}
        >
          <div
            onClick={() => setLightboxState(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />
          <div className="ozaas-label-fade relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 dark:border-white/10 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-bold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
                  {lightboxState.review.reviewerName} ·{' '}
                  {lightboxState.review.location}
                </p>
                <p className="text-xs leading-snug text-gray-500 dark:text-[#FAF9F6]/65 break-words">
                  {lightboxState.review.caption ||
                    lightboxState.review.productTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxState(null)}
                aria-label="Close unboxing photo"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="aspect-[4/3] w-full bg-[#F1ECE2] dark:bg-[#071A1B]">
              <img
                src={
                  lightboxState.review.photos?.[lightboxState.photoIdx] ||
                  lightboxState.review.photos?.[0] ||
                  productMap.get(lightboxState.review.productId)?.image ||
                  ''
                }
                alt={`${lightboxState.review.reviewerName} unboxing ${lightboxState.review.productTitle}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>

            {lightboxState.review.photos &&
              lightboxState.review.photos.length > 1 && (
                <div className="flex items-center gap-2 border-t border-gray-100 dark:border-white/10 px-5 py-2.5 overflow-x-auto">
                  {lightboxState.review.photos.map((photo, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setLightboxState({
                          review: lightboxState.review,
                          photoIdx: idx,
                        })
                      }
                      className={`h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 ${
                        idx === lightboxState.photoIdx
                          ? 'border-[#E05A36] dark:border-[#F59E0B]'
                          : 'border-transparent opacity-70'
                      }`}
                    >
                      <img
                        src={photo}
                        alt={`Thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

            <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs sm:text-sm text-gray-700 dark:text-[#FAF9F6]/85">
                “{lightboxState.review.comment}”
              </p>
              {productMap.get(lightboxState.review.productId) && (
                <button
                  type="button"
                  onClick={() => {
                    const target = productMap.get(lightboxState.review.productId);
                    setLightboxState(null);
                    if (target) onSelectProduct(target);
                  }}
                  className="min-h-[42px] shrink-0 rounded-xl bg-terracotta-cta px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-105 whitespace-nowrap"
                >
                  Shop This Model
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ReviewComposerModal
        isOpen={isComposerOpen}
        onClose={() => setIsComposerOpen(false)}
        onSubmitted={() => {
          setDepartmentFilter('All');
          setPhotosOnly(false);
          setActiveIndex(0);
        }}
      />
    </section>
  );
};
