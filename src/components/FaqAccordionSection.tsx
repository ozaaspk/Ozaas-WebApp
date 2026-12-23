import React, { useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';
import { WhatsAppIcon } from './WhatsAppIcon';
import { trackClick } from '../utils/analytics';
import { buildWhatsAppUrl } from '../utils/formatters';

type FaqTopic = 'All' | 'Delivery & COD' | 'Warranty & Authenticity' | 'Product Care';

interface FaqItem {
  id: string;
  topic: Exclude<FaqTopic, 'All'>;
  question: string;
  answer: string;
}

const FAQ_TABS: { id: FaqTopic; label: string }[] = [
  { id: 'All', label: 'All Questions' },
  { id: 'Delivery & COD', label: 'COD & Shipping' },
  { id: 'Warranty & Authenticity', label: 'Thermex Warranty' },
  { id: 'Product Care', label: 'Product Care' },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'cod-karachi-dispatch',
    topic: 'Delivery & COD',
    question: 'How fast is Cash on Delivery in Karachi and across Pakistan?',
    answer:
      'Orders across Karachi ship same-day or next working day directly from our Sector 7D/1 North Karachi dispatch hub. Nationwide Cash on Delivery orders to Lahore, Islamabad, Rawalpindi, Multan, Faisalabad, Peshawar, Quetta, and all major cities arrive within 2 to 5 working days with secure open-box inspection before payment.',
  },
  {
    id: 'worldwide-shipping',
    topic: 'Delivery & COD',
    question: 'Do you deliver Thermex™ giftsets and flasks internationally?',
    answer:
      'Yes. In addition to Cash on Delivery across Pakistan, we dispatch export-grade foam-packed Thermex™ parcels worldwide to UAE, Saudi Arabia, UK, USA, Canada, and Europe. Select your country and city inside the location selector or confirm express air courier charges directly via WhatsApp checkout.',
  },
  {
    id: 'open-box-inspection',
    topic: 'Delivery & COD',
    question: 'Can I inspect my parcel on Cash on Delivery before paying the rider?',
    answer:
      'Yes — every Thermex™ vacuum flask, water cooler, hotpot, and giftset packed by OZAAS arrives with outer transit protection and our dispatch slip so you can verify model code, finish color, glass integrity, and completeness upon doorstep delivery.',
  },
  {
    id: 'thermex-authenticity',
    topic: 'Warranty & Authenticity',
    question: 'Are these 100% original Thermex™ thermal products with warranty support?',
    answer:
      'Every product sold on OZAAS (ozaaspk.com) is 100% genuine factory-direct Thermex™ thermal ware. Before leaving North Karachi, each unit undergoes thermal seal & faucet inspection, and we back genuine manufacturing defects or transit damage reported within 7 days of delivery with prompt replacement.',
  },
  {
    id: 'glass-refill-warranty',
    topic: 'Warranty & Authenticity',
    question: 'What happens if a vacuum flask or cooler arrives damaged in transit?',
    answer:
      'If a double-wall vacuum liner, outer lid, or cooler faucet sustains transit damage during delivery, capture a quick photo or unboxing clip on delivery day and message our WhatsApp support (+92 337 6188887). Our hub arranges a priority replacement part or full unit swap at zero extra shipping fee.',
  },
  {
    id: 'giftset-contents',
    topic: 'Warranty & Authenticity',
    question: 'What is the difference between 4-Piece and 5-Piece Thermex™ Giftsets?',
    answer:
      'Every 4-Piece Giftset pairs 1 Insulated Water Cooler (9 Ltr in Vol:2 TGS002 or 11 Ltr in Vol:1 TGS001) with 3 Nested Insulated Hotpots (Small, Medium & Large). The 5-Piece Giftset adds a matching 1 Ltr Thermex™ Vacuum Flask finished in the exact same colorway.',
  },
  {
    id: 'pre-warm-technique',
    topic: 'Product Care',
    question: 'How do I maximize 24-hour heat and chill retention in flasks and hotpots?',
    answer:
      'Pre-temper your flask or casserole for 30 seconds: swirl a splash of hot water before filling chai or biryani (or cold water before filling iced beverages), pour it out, then fill immediately and lock the silicone-gasket lid cleanly to minimize initial temperature drop.',
  },
  {
    id: 'glass-refill-safety',
    topic: 'Product Care',
    question: 'How should I clean glass-liner vacuum flasks, copper shells, and mirror finishes?',
    answer:
      'Wash stainless interiors and glass vacuum refills gently with warm water, mild dish liquid, and a soft bottle brush or warm baking soda rinse. Never drop whole ice cubes directly into an empty glass refill, avoid abrasive steel wool on mirror or copper exteriors, and wipe lids dry after washing.',
  },
];

const FAQ_NUM_RE = /\b(11|24|30|9|7|2|5|4|3|1)\b/g;

function renderFaqWithCounting(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  FAQ_NUM_RE.lastIndex = 0;

  while ((match = FAQ_NUM_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[1];
    const decimals = token.includes('.') ? token.split('.')[1].length : 0;
    parts.push(
      <AnimatedNumber
        key={`faq-num-${match.index}-${token}`}
        value={Number(token)}
        decimals={decimals}
        useGrouping={false}
        durationMs={1500}
      />
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : text;
}

export const FaqAccordionSection: React.FC = () => {
  const [activeTopic, setActiveTopic] = useState<FaqTopic>('All');
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const visibleItems = useMemo(() => {
    if (activeTopic === 'All') return FAQ_ITEMS;
    return FAQ_ITEMS.filter((item) => item.topic === activeTopic);
  }, [activeTopic]);

  const handleToggle = (id: string) => {
    trackClick(`faq_toggle:${id}`);
    setOpenId((prev) => (prev === id ? '' : id));
  };

  return (
    <section
      id="faq"
      className="cv-auto scroll-mt-16 border-t border-gray-200/80 dark:border-white/10 bg-white dark:bg-[#0A2021] py-12 md:py-16 transition-colors duration-200"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Editorial Summary & Topic Filter */}
          <div className="lg:col-span-4 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E05A36] dark:text-[#F59E0B]">
                Customer Support &amp; Answers
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-bold text-[#112425] dark:text-[#FAF9F6] sm:text-3xl [text-wrap:balance]">
                Frequently Asked Questions
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                Clear details on Cash on Delivery dispatch, Thermex™ original
                warranty coverage, and everyday care for vacuum flasks, coolers,
                and hotpots.
              </p>
            </div>

            <LayoutGroup id="faq-topic-tabs">
              <div
                role="tablist"
                aria-label="Filter FAQ topics"
                className="flex flex-wrap gap-1.5 rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D2728] p-1.5"
              >
                {FAQ_TABS.map((tab) => {
                  const active = activeTopic === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setActiveTopic(tab.id);
                        const firstMatch =
                          tab.id === 'All'
                            ? FAQ_ITEMS[0]
                            : FAQ_ITEMS.find((i) => i.topic === tab.id);
                        if (firstMatch) setOpenId(firstMatch.id);
                      }}
                      className={`relative min-h-[36px] flex-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors duration-300 whitespace-nowrap ${
                        active
                          ? 'text-white'
                          : 'text-gray-600 dark:text-[#FAF9F6]/75 hover:text-[#112425] dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="ozaas-faq-topic-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 175,
                            damping: 24,
                            mass: 1.05,
                          }}
                          className="absolute inset-0 rounded-xl bg-[#0F3D3E] dark:bg-[#165B5C] shadow-xs"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </LayoutGroup>

            <div className="rounded-2xl border border-gray-200/90 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D2728] p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0F3D3E] dark:text-[#5EEAD4]">
                <HelpCircle className="h-4 w-4 shrink-0" />
                <span>Need model sizing or bridal quote help?</span>
              </div>
              <p className="text-xs leading-relaxed text-gray-600 dark:text-[#FAF9F6]/70">
                Message our North Karachi dispatch team directly on WhatsApp for
                live colorway photos or bulk family order assistance.
              </p>
              <a
                href={buildWhatsAppUrl(
                  'Assalam-o-Alaikum OZAAS! I have a question regarding Thermex delivery / warranty.'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="ozaas-tactile inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp-cta px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:brightness-105"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Ask on WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Right Interactive Accordion List */}
          <div className="lg:col-span-8 space-y-3">
            {visibleItems.map((item, idx) => {
              const isOpen = openId === item.id;
              const panelId = `faq-panel-${item.id}`;
              const triggerId = `faq-trigger-${item.id}`;
              return (
                <div
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                    isOpen
                      ? 'border-[#0F3D3E]/45 dark:border-[#5EEAD4]/40 bg-[#FAF9F6] dark:bg-[#0D2728] shadow-xs'
                      : 'border-gray-200 dark:border-white/10 bg-[#FAF9F6]/65 dark:bg-[#0D2728]/70 hover:border-gray-300 dark:hover:border-white/25'
                  }`}
                >
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => handleToggle(item.id)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5 text-left"
                  >
                    <div className="min-w-0">
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
                        <AnimatedNumber
                          value={idx + 1}
                          padTo={2}
                          useGrouping={false}
                          durationMs={1400}
                        />{' '}
                        · {item.topic}
                      </span>
                      <span className="mt-1 block font-display text-sm sm:text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                        {renderFaqWithCounting(item.question)}
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                        isOpen
                          ? 'rotate-180 border-[#0F3D3E] dark:border-[#5EEAD4] bg-[#0F3D3E] dark:bg-[#5EEAD4] text-white dark:text-[#071A1B]'
                          : 'border-gray-200 dark:border-white/15 bg-white dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6]'
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-gray-200/70 dark:border-white/10 px-4 py-4 sm:px-6 text-xs sm:text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80">
                          {renderFaqWithCounting(item.answer)}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
