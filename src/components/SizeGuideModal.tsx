import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Droplets,
  Flame,
  Gift,
  Ruler,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ProductCategory } from '../types/store';

interface SizeGuideModalProps {
  isOpen: boolean;
  initialCategory?: ProductCategory;
  onClose: () => void;
  onApplyRecommendation?: (category: ProductCategory, searchTerm?: string) => void;
}

interface GuideRecommendation {
  id: string;
  needLabel: string;
  peopleLabel: string;
  recommendedSize: string;
  capacityLabel: string;
  bestFor: string;
  retention: string;
  searchHint?: string;
}

interface DepartmentGuide {
  category: ProductCategory;
  shortLabel: string;
  headline: string;
  subtitle: string;
  recommendations: GuideRecommendation[];
}

const DEPARTMENT_GUIDES: DepartmentGuide[] = [
  {
    category: 'Insulated Hotpots',
    shortLabel: 'Hotpots',
    headline: 'Choose the Right Thermex™ Casserole / Hotpot Size',
    subtitle:
      'Pick how many people you usually serve — we will recommend the best roti, salan, or biryani size.',
    recommendations: [
      {
        id: 'hp-small',
        needLabel: 'Daily Rotis / 2–3 People',
        peopleLabel: '2–3 Persons',
        recommendedSize: 'Small',
        capacityLabel: '1.5 Ltr Interior',
        bestFor: '6–8 fresh chapatis, small salan bowls, or side dishes.',
        retention: 'Keeps food piping hot up to 6–8 hours',
        searchHint: 'Hotpot',
      },
      {
        id: 'hp-medium',
        needLabel: 'Family Dinner / 4–6 People',
        peopleLabel: '4–6 Persons',
        recommendedSize: 'Medium',
        capacityLabel: '2.5 Ltr Interior',
        bestFor: '10–14 chapatis, family curry, or everyday pulao servings.',
        retention: 'Double-wall PU foam retains heat 6–8 hours',
        searchHint: 'Hotpot',
      },
      {
        id: 'hp-large',
        needLabel: 'Dawat / Biryani for 7–10+',
        peopleLabel: '7–10+ Persons',
        recommendedSize: 'Large',
        capacityLabel: '3.5–4.0 Ltr Interior',
        bestFor: 'Full family biryani, nihari, or large festive roti stack.',
        retention: 'Thick stainless liner locks in aroma & steam',
        searchHint: 'Hotpot',
      },
      {
        id: 'hp-3pc',
        needLabel: 'Complete Nested Set (S+M+L)',
        peopleLabel: 'All Occasions',
        recommendedSize: '3 Pcs Set (S+M+L)',
        capacityLabel: 'Small + Medium + Large',
        bestFor:
          'Rotis, gravy, and rice served together with a cohesive kitchen look.',
        retention: 'Save up to Rs. 2,000 vs buying single pieces',
        searchHint: '3 Pcs',
      },
    ],
  },
  {
    category: 'Water Coolers',
    shortLabel: 'Water Coolers',
    headline: 'Find Your Ideal Thermex™ Water Cooler Capacity',
    subtitle:
      'Built for scorching Pakistani summers with food-grade insulation and drip-free push taps.',
    recommendations: [
      {
        id: 'wc-travel',
        needLabel: 'Car Trips & Picnics',
        peopleLabel: '2–3 Persons',
        recommendedSize: '4.5 Ltr',
        capacityLabel: 'Compact Travel (TC003)',
        bestFor: 'Easy one-hand carry for road trips, bedside use, or desks.',
        retention: 'Ice-cold hydration up to 24 hours',
        searchHint: '4.5 Ltr',
      },
      {
        id: 'wc-family',
        needLabel: 'Everyday Family Kitchen',
        peopleLabel: '4–6 Persons',
        recommendedSize: '9 Ltr (TC002)',
        capacityLabel: 'Standard Family Capacity',
        bestFor: 'Fits neatly on kitchen counters or dining tables all day.',
        retention: 'Chilled ice water lock 24–36 hours',
        searchHint: '9 Ltr',
      },
      {
        id: 'wc-xl',
        needLabel: 'Joint Family / Office / Dawat',
        peopleLabel: '8+ Persons',
        recommendedSize: '11 Ltr (TC001)',
        capacityLabel: 'Extra-Large Capacity',
        bestFor:
          'Fewer refills during summers, offices, masjids, and big gatherings.',
        retention: 'Heavy-duty PU insulation keeps ice 30–36+ hours',
        searchHint: '11 Ltr',
      },
    ],
  },
  {
    category: 'Vacuum Flasks',
    shortLabel: 'Vacuum Flasks',
    headline: 'Pick Your Thermex™ Flask Size (Chai, Coffee & Water)',
    subtitle:
      'Select your daily cup count to match the right stainless-steel or glass-lined vacuum flask.',
    recommendations: [
      {
        id: 'vf-compact',
        needLabel: 'Personal Office / School Bag',
        peopleLabel: '2–3 Cups (350–600 ml)',
        recommendedSize: '500 ml / 600 ml',
        capacityLabel: 'Compact Daily Carry',
        bestFor:
          'Desi chai, green tea, baby formula water, or gym hydration.',
        retention: 'Piping hot or ice-cold 12–18 hours',
        searchHint: '600',
      },
      {
        id: 'vf-standard',
        needLabel: 'Breakfast & Family Chai Table',
        peopleLabel: '4–6 Cups (1 Ltr)',
        recommendedSize: '1 Ltr',
        capacityLabel: '1000 ml (Most Popular)',
        bestFor:
          'Doodh patti chai, kahwa, and serving guests straight at the table.',
        retention: 'Stays piping hot up to 24 hours',
        searchHint: '1 Ltr',
      },
      {
        id: 'vf-large',
        needLabel: 'Guests, Travel & Office',
        peopleLabel: '7–12 Cups (1.3–2 Ltr)',
        recommendedSize: '1.3 Ltr – 2 Ltr',
        capacityLabel: 'High-Volume Hospitality',
        bestFor:
          'Long highway journeys, boardrooms, and hosting 6–10 guests cleanly.',
        retention: 'Triple-insulated vacuum core retains heat 24+ hours',
        searchHint: '2 Ltr',
      },
    ],
  },
  {
    category: 'Giftsets',
    shortLabel: 'Giftsets',
    headline: 'Bridal, Jahez & Housewarming Giftset Guide',
    subtitle:
      'Curated factory-matched color boxes ready for weddings, anniversaries, and new homes.',
    recommendations: [
      {
        id: 'gs-4pc',
        needLabel: 'Housewarming / Compact Gift',
        peopleLabel: '4 Pieces Box',
        recommendedSize: '4 Pcs Giftset',
        capacityLabel: 'Water Cooler + 3 Nested Hotpots',
        bestFor:
          'Practical everyday set in Satin Copper, Emerald, or Brushed Steel.',
        retention: 'Includes 1× 9 Ltr Cooler + Small/Med/Large Hotpots',
        searchHint: '4 Pcs',
      },
      {
        id: 'gs-5pc',
        needLabel: 'Wedding / Bridal Jahez Flagship',
        peopleLabel: '5 Pieces Box',
        recommendedSize: '5 Pcs Giftset (Vol:1 / Vol:2)',
        capacityLabel: 'Cooler + 3 Hotpots + 1 Ltr Flask',
        bestFor:
          'Complete matching thermal table suite with presentation box & handle.',
        retention: 'Includes 1× Water Cooler + 3× Hotpots + 1× Vacuum Flask',
        searchHint: '5 Pcs',
      },
    ],
  },
];

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  initialCategory = 'Insulated Hotpots',
  onClose,
  onApplyRecommendation,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>(initialCategory);
  const [selectedRecId, setSelectedRecId] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setSelectedCategory(initialCategory);
    const guide =
      DEPARTMENT_GUIDES.find((g) => g.category === initialCategory) ||
      DEPARTMENT_GUIDES[0];
    setSelectedRecId(guide.recommendations[1]?.id || guide.recommendations[0].id);
  }, [isOpen, initialCategory]);

  const activeGuide =
    DEPARTMENT_GUIDES.find((g) => g.category === selectedCategory) ||
    DEPARTMENT_GUIDES[0];
  const activeRec =
    activeGuide.recommendations.find((r) => r.id === selectedRecId) ||
    activeGuide.recommendations[0];

  const handleTabSwitch = (cat: ProductCategory) => {
    setSelectedCategory(cat);
    const guide = DEPARTMENT_GUIDES.find((g) => g.category === cat);
    if (guide) {
      setSelectedRecId(
        guide.recommendations[1]?.id || guide.recommendations[0].id
      );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-3 sm:p-5">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            role="dialog"
            aria-modal="true"
            aria-label="Thermex Interactive Capacity and Size Guide"
            className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] shadow-2xl"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-luxury text-white">
                  <Ruler className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                    Thermex™ Size &amp; Capacity Helper
                  </h2>
                  <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                    Pick your serving need to find the right size instantly
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close size guide"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Department Switcher Tabs */}
            <div className="shrink-0 border-b border-gray-200/80 dark:border-white/10 bg-white/80 dark:bg-[#0D2728]/80 px-4 py-2.5 sm:px-6">
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {DEPARTMENT_GUIDES.map((guide) => {
                  const active = guide.category === selectedCategory;
                  return (
                    <button
                      key={guide.category}
                      type="button"
                      onClick={() => handleTabSwitch(guide.category)}
                      className={`min-h-[36px] shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                        active
                          ? 'bg-terracotta-cta text-white shadow-xs'
                          : 'border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6]/80 hover:border-[#0F3D3E]/40'
                      }`}
                    >
                      {guide.category === 'Insulated Hotpots' && (
                        <Flame className="h-3.5 w-3.5" />
                      )}
                      {guide.category === 'Water Coolers' && (
                        <Droplets className="h-3.5 w-3.5" />
                      )}
                      {guide.category === 'Vacuum Flasks' && (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {guide.category === 'Giftsets' && (
                        <Gift className="h-3.5 w-3.5" />
                      )}
                      <span>{guide.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Selector & Recommendation Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              <div>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                  {activeGuide.headline}
                </h3>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-[#FAF9F6]/70">
                  {activeGuide.subtitle}
                </p>
              </div>

              {/* Interactive Use-Case Selector Pills */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-[#FAF9F6]/60">
                  1. Select Your Serving / Family Need
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {activeGuide.recommendations.map((rec) => {
                    const selected = rec.id === activeRec.id;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => setSelectedRecId(rec.id)}
                        className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-[#0F3D3E] dark:border-[#5EEAD4] bg-[#0F3D3E]/8 dark:bg-[#5EEAD4]/12 shadow-xs'
                            : 'border-gray-200 dark:border-white/12 bg-white dark:bg-[#0D2728] hover:border-[#0F3D3E]/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#112425] dark:text-[#FAF9F6]">
                            {rec.needLabel}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                            <Users className="h-3 w-3 shrink-0" />
                            <span>{rec.peopleLabel}</span>
                          </p>
                        </div>
                        <span
                          className={`font-mono-num shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                            selected
                              ? 'bg-[#0F3D3E] text-white dark:bg-[#5EEAD4] dark:text-[#071A1B]'
                              : 'bg-gray-100 dark:bg-white/10 text-[#0F3D3E] dark:text-[#5EEAD4]'
                          }`}
                        >
                          {rec.recommendedSize}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Highlighted Recommendation Card */}
              <div className="rounded-2xl border-2 border-[#0F3D3E]/30 dark:border-[#5EEAD4]/35 bg-white dark:bg-[#0D2728] p-4 sm:p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#16A34A]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#15803D] dark:text-[#4ADE80]">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Best Match for You</span>
                    </span>
                    <h4 className="font-display mt-2 text-lg sm:text-xl font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                      {activeRec.recommendedSize} · {activeRec.capacityLabel}
                    </h4>
                  </div>

                  {onApplyRecommendation && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyRecommendation(
                          activeGuide.category,
                          activeRec.searchHint
                        );
                        onClose();
                      }}
                      className="min-h-[40px] shrink-0 rounded-xl bg-terracotta-cta px-4 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-105"
                    >
                      View Matching Models
                    </button>
                  )}
                </div>

                <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#112425] dark:text-[#FAF9F6]/90">
                  <strong>Ideal for:</strong> {activeRec.bestFor}
                </p>
                <p className="mt-1.5 text-xs font-medium text-gray-600 dark:text-[#FAF9F6]/70">
                  <strong>Thermal Performance:</strong> {activeRec.retention}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
