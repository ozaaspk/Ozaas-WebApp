import React, { useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { KITCHEN_JOURNAL_ENTRIES, KitchenJournalEntry, JournalTopic } from '../data/kitchenJournal';
import { useStore } from '../context/StoreContext';
import { Product, ProductSelection } from '../types/store';
import { AnimatedNumber, AnimatedPrice } from './AnimatedNumber';
import { WhatsAppIcon } from './WhatsAppIcon';
import { trackClick } from '../utils/analytics';
import { buildWhatsAppShareUrl, formatPkr, formatPkrNoBreak } from '../utils/formatters';

interface KitchenJournalSectionProps {
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (
    product: Product,
    sourceEl?: HTMLElement | null,
    selection?: ProductSelection
  ) => void;
}

type TopicFilter = 'All' | JournalTopic;

const TOPIC_TABS: { id: TopicFilter; label: string }[] = [
  { id: 'All', label: 'All Guides' },
  { id: 'Recipe', label: 'Kitchen Recipes' },
  { id: 'Care Tip', label: 'Thermex Care Tips' },
];

const INLINE_NUM_RE = /\b(11|4\.5|24|20|30|60|15|9|4|5|6|2|3|1)\b/g;

function renderJournalTextWithCounting(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  INLINE_NUM_RE.lastIndex = 0;

  while ((match = INLINE_NUM_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[1];
    const decimals = token.includes('.') ? token.split('.')[1].length : 0;
    parts.push(
      <AnimatedNumber
        key={`jr-num-${match.index}-${token}`}
        value={Number(token)}
        decimals={decimals}
        useGrouping={false}
        durationMs={1600}
      />
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : text;
}

export const KitchenJournalSection: React.FC<KitchenJournalSectionProps> = ({
  onSelectProduct,
  onQuickAdd,
}) => {
  const { products } = useStore();
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('All');
  const [activeEntry, setActiveEntry] = useState<KitchenJournalEntry | null>(
    null
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const visibleEntries = useMemo(() => {
    if (topicFilter === 'All') return KITCHEN_JOURNAL_ENTRIES;
    return KITCHEN_JOURNAL_ENTRIES.filter((entry) => entry.topic === topicFilter);
  }, [topicFilter]);

  const activeFeaturedProduct = activeEntry
    ? productMap.get(activeEntry.featuredProductId)
    : undefined;

  const handleOpenArticle = (entry: KitchenJournalEntry) => {
    trackClick(`journal:${entry.id}`);
    setActiveEntry(entry);
  };

  return (
    <section
      id="kitchen-journal"
      className="cv-auto scroll-mt-16 border-t border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#0A2021] py-12 md:py-16 transition-colors duration-200"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header + Segmented Topic Filter */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
              Beverage &amp; Cooking Guides
            </p>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl [text-wrap:balance]">
              Kitchen Tips &amp; Recipes
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
              Practical everyday recipes, hosting techniques, and simple thermal
              care habits engineered to get full <AnimatedNumber value={24} durationMs={1600} />-hour performance from your
              Thermex™ flasks, hotpots, and coolers.
            </p>
          </div>

          <LayoutGroup id="journal-topic-tabs">
            <div
              role="tablist"
              aria-label="Filter Kitchen Journal articles"
              className="inline-flex w-fit items-center gap-1 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#0D2728] p-1"
            >
              {TOPIC_TABS.map((tab) => {
                const active = topicFilter === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      trackClick(`journal_filter:${tab.id}`);
                      setTopicFilter(tab.id);
                    }}
                    className={`relative min-h-[38px] rounded-lg px-3 sm:px-3.5 py-1.5 text-xs font-semibold transition-colors duration-300 whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white dark:text-[#071A1B]'
                        : 'text-gray-600 dark:text-[#FAF9F6]/75 hover:text-[#112425] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="journal-topic-pill"
                        transition={{
                          type: 'spring',
                          stiffness: 175,
                          damping: 24,
                          mass: 1.05,
                        }}
                        className="absolute inset-0 rounded-lg bg-[#0F3D3E] dark:bg-[#5EEAD4] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>

        {/* 4-Card Editorial Grid (single elevation, zero-pill metadata, clean 4:3 framing) */}
        <div
          className={`mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 ${
            visibleEntries.length >= 4
              ? 'lg:grid-cols-4'
              : visibleEntries.length === 3
              ? 'lg:grid-cols-3'
              : 'lg:grid-cols-2'
          }`}
        >
          {visibleEntries.map((entry) => {
            const featuredProduct = productMap.get(entry.featuredProductId);
            const imgFailed = Boolean(failedImages[entry.id]);

            return (
              <article
                key={entry.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D2728] transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#0F3D3E]/35 dark:hover:border-[#5EEAD4]/35"
              >
                {/* 4:3 Visual Header */}
                <button
                  type="button"
                  onClick={() => handleOpenArticle(entry)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1ECE2] dark:bg-[#092021] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D3E]"
                  aria-label={`Read ${entry.title}`}
                >
                  {!imgFailed ? (
                    <img
                      src={entry.image}
                      alt={entry.imageAlt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [entry.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F3D3E]/15 via-[#FAF9F6] to-[#E05A36]/15 dark:from-[#0F3D3E]/40 dark:to-[#071A1B] p-4 text-center">
                      {entry.topic === 'Recipe' ? (
                        <Utensils className="h-7 w-7 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                      ) : (
                        <Sparkles className="h-7 w-7 text-[#E05A36] dark:text-[#F59E0B]" />
                      )}
                      <span className="text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                        {entry.categoryLabel}
                      </span>
                    </div>
                  )}
                </button>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    {/* Clean Unboxed Metadata (Zero Pills) */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-[#FAF9F6]/60">
                      <span className="font-semibold text-[#E05A36] dark:text-[#F59E0B]">
                        {entry.categoryLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <AnimatedNumber
                          value={entry.readMinutes}
                          useGrouping={false}
                          durationMs={1400}
                        />{' '}
                        min read
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-base sm:text-[17px] font-bold leading-snug text-[#112425] dark:text-[#FAF9F6]">
                      <button
                        type="button"
                        onClick={() => handleOpenArticle(entry)}
                        className="text-left hover:text-[#0F3D3E] dark:hover:text-[#5EEAD4] transition-colors focus:outline-none focus-visible:underline"
                      >
                        {renderJournalTextWithCounting(entry.title)}
                      </button>
                    </h3>

                    <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-gray-600 dark:text-[#FAF9F6]/70">
                      {renderJournalTextWithCounting(entry.excerpt)}
                    </p>
                  </div>

                  {/* Utility Footer: Featured Thermex Model + Read Button */}
                  <div className="mt-4 space-y-3 border-t border-gray-100 dark:border-white/10 pt-3.5">
                    {featuredProduct && (
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(featuredProduct)}
                          className="min-w-0 font-semibold leading-snug text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline text-left break-words"
                          title={featuredProduct.title}
                        >
                          {entry.featuredProductBadge}
                        </button>
                        <div className="flex items-baseline gap-x-3.5 shrink-0">
                          <span className="font-mono-num font-bold text-[#112425] dark:text-[#FAF9F6]">
                            <AnimatedPrice amount={featuredProduct.pricePkr} />
                          </span>
                          {featuredProduct.comparePricePkr &&
                            featuredProduct.comparePricePkr > featuredProduct.pricePkr && (
                              <span className="font-mono-num text-[10px] text-gray-500/85 dark:text-[#FAF9F6]/50 line-through decoration-[#DC2626]/70 whitespace-nowrap">
                                {formatPkrNoBreak(featuredProduct.comparePricePkr)}
                              </span>
                            )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenArticle(entry)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#E05A36] dark:text-[#F59E0B] hover:underline whitespace-nowrap"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Read Guide</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </button>

                      {featuredProduct && (
                        <button
                          type="button"
                          onClick={(e) => {
                            trackClick(`journal_quick_add:${featuredProduct.id}`);
                            onQuickAdd(featuredProduct, e.currentTarget);
                          }}
                          disabled={featuredProduct.stockStatus === 'Out of Stock'}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F3D3E] dark:bg-[#165B5C] px-3 py-1.5 text-[11px] font-semibold text-white hover:brightness-110 disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <ShoppingBag className="h-3 w-3" />
                          <span>Shop Item</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Interactive Recipe & Care Guide Reader Modal */}
      {activeEntry && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeEntry.title}
        >
          <div
            onClick={() => setActiveEntry(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <div className="ozaas-label-fade relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl sm:rounded-3xl">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                <span className="font-semibold text-[#E05A36] dark:text-[#F59E0B]">
                  {activeEntry.categoryLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <AnimatedNumber
                    value={activeEntry.readMinutes}
                    useGrouping={false}
                    durationMs={1400}
                  />{' '}
                  min read
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveEntry(null)}
                aria-label="Close kitchen guide"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Article Content */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#F1ECE2] dark:bg-[#092021]">
                <img
                  src={activeEntry.image}
                  alt={activeEntry.imageAlt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>

              <div>
                <h3 className="font-display text-xl sm:text-2xl font-bold leading-snug text-[#112425] dark:text-[#FAF9F6]">
                  {renderJournalTextWithCounting(activeEntry.title)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80">
                  {renderJournalTextWithCounting(activeEntry.excerpt)}
                </p>
              </div>

              {/* Ingredients / Prep Checklist */}
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F3D3E] dark:text-[#5EEAD4]">
                  {activeEntry.topic === 'Recipe'
                    ? 'Kitchen Prep & Ratios'
                    : 'Care Essentials'}
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#112425] dark:text-[#FAF9F6]/85">
                  {activeEntry.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>{renderJournalTextWithCounting(item)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Numbered Method Steps */}
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
                  Step-by-Step Method
                </p>
                {activeEntry.steps.map((step, idx) => (
                  <div
                    key={step.heading}
                    className="flex gap-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#092021] p-4"
                  >
                    <span className="font-mono-num text-sm font-bold text-[#E05A36] dark:text-[#F59E0B] shrink-0">
                      <AnimatedNumber
                        value={idx + 1}
                        padTo={2}
                        useGrouping={false}
                        durationMs={1400}
                      />
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-[#112425] dark:text-[#FAF9F6]">
                        {renderJournalTextWithCounting(step.heading)}
                      </h4>
                      <p className="mt-1 text-xs sm:text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                        {renderJournalTextWithCounting(step.detail)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pro Dispatch / Care Note */}
              <div className="rounded-2xl border border-amber-200/80 dark:border-amber-500/25 bg-amber-50/70 dark:bg-amber-950/25 p-4 text-xs sm:text-sm leading-relaxed text-amber-950 dark:text-amber-100">
                <span className="font-bold">Thermex Utility Note: </span>
                {renderJournalTextWithCounting(activeEntry.proTip)}
              </div>

              {/* Featured Product Utility Card */}
              {activeFeaturedProduct && (
                <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={activeFeaturedProduct.image}
                      alt={activeFeaturedProduct.title}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-xl bg-white object-contain p-1 border border-gray-200 dark:border-white/10"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
                        Featured Thermex Model
                      </p>
                      <p className="text-sm font-bold leading-snug text-[#112425] dark:text-[#FAF9F6] break-words">
                        {activeFeaturedProduct.title}
                      </p>
                      <div className="flex items-baseline gap-x-4 gap-y-0.5 flex-wrap">
                        <span className="font-mono-num text-sm font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                          <AnimatedPrice amount={activeFeaturedProduct.pricePkr} />
                        </span>
                        {activeFeaturedProduct.comparePricePkr &&
                          activeFeaturedProduct.comparePricePkr >
                            activeFeaturedProduct.pricePkr && (
                            <span className="font-mono-num text-xs text-gray-500/85 dark:text-[#FAF9F6]/50 line-through decoration-[#DC2626]/70 whitespace-nowrap">
                              {formatPkrNoBreak(activeFeaturedProduct.comparePricePkr)}
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const chosen = activeFeaturedProduct;
                        setActiveEntry(null);
                        onSelectProduct(chosen);
                      }}
                      className="min-h-[42px] rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-50 dark:hover:bg-white/10 whitespace-nowrap"
                    >
                      View Model
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        onQuickAdd(activeFeaturedProduct, e.currentTarget);
                        setActiveEntry(null);
                      }}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-terracotta-cta px-4 text-xs font-semibold text-white shadow-xs hover:brightness-105 whitespace-nowrap"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Add to Cart</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Share Guide Action */}
              <div className="flex items-center justify-end border-t border-gray-100 dark:border-white/10 pt-3">
                <a
                  href={buildWhatsAppShareUrl(
                    `${activeEntry.title}\n\n${activeEntry.excerpt}\n\n${
                      activeFeaturedProduct
                        ? `${activeFeaturedProduct.title} (${formatPkr(
                            activeFeaturedProduct.pricePkr
                          )})\n`
                        : ''
                    }Read on OZAAS: ${
                      typeof window !== 'undefined'
                        ? `${window.location.origin}/#kitchen-journal`
                        : 'https://ozaaspk.com/#kitchen-journal'
                    }`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#16A34A]/35 bg-[#16A34A]/10 px-3.5 text-xs font-semibold text-[#15803D] dark:text-[#4ADE80] hover:bg-[#16A34A]/15 whitespace-nowrap"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  <span>Share Tip on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
