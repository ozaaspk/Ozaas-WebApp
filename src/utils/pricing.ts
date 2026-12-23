import { CartBundleSummary, CartItem, Product, ProductCategory } from '../types/store';

/**
 * Psychological *99 pricing rule:
 * - Already ending in 99 (e.g. 4,299) -> stays 4,299 (idempotent)
 * - Any price >= 100 -> rounds down to the preceding *99 tier:
 *   4,382 -> 4,299 | 4,682 -> 4,599 | 3,864 -> 3,799 | 4,200 -> 4,199
 */
export function toCharmPrice99(rawPrice: number): number {
  if (!Number.isFinite(rawPrice) || rawPrice <= 0) return 0;
  const rounded = Math.round(rawPrice);
  if (rounded < 100) return rounded;
  if (rounded % 100 === 99) return rounded;
  return Math.max(99, Math.floor(rounded / 100) * 100 - 1);
}

function stableHashInt(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Compute an authentic, deterministic higher cut-through original price (*99)
 * for any Thermex item or size variant so every product displays a clean crossed-out price.
 */
export function computeComparePrice99(
  sellingPricePkr: number,
  seedKey: string,
  category?: ProductCategory
): number {
  const safePrice = toCharmPrice99(sellingPricePkr);
  if (safePrice <= 0) return 0;

  const baseMarkupPct =
    category === 'Giftsets'
      ? 20
      : category === 'Water Coolers'
      ? 19
      : category === 'Insulated Hotpots'
      ? 18
      : 17;
  const variancePct = stableHashInt(seedKey) % 6; // +0% to +5%
  const rawCompare = Math.round(safePrice * (1 + (baseMarkupPct + variancePct) / 100));
  const charmCompare = toCharmPrice99(rawCompare);
  return charmCompare >= safePrice + 200 ? charmCompare : toCharmPrice99(safePrice + 300);
}

export function applyCharmPricingToProduct(product: Product): Product {
  const nextPrice = toCharmPrice99(product.pricePkr);
  const candidateCompare =
    typeof product.comparePricePkr === 'number' && product.comparePricePkr > nextPrice
      ? toCharmPrice99(product.comparePricePkr)
      : computeComparePrice99(nextPrice, product.id, product.category);
  const nextCompare =
    candidateCompare > nextPrice
      ? candidateCompare
      : computeComparePrice99(nextPrice, product.id, product.category);

  const nextSizes = product.sizes?.map((size) => {
    const sizePrice = toCharmPrice99(size.pricePkr);
    const sizeCompareCandidate =
      typeof size.comparePricePkr === 'number' && size.comparePricePkr > sizePrice
        ? toCharmPrice99(size.comparePricePkr)
        : computeComparePrice99(
            sizePrice,
            `${product.id}:${size.label}`,
            product.category
          );
    const finalSizeCompare =
      sizeCompareCandidate > sizePrice
        ? sizeCompareCandidate
        : computeComparePrice99(
            sizePrice,
            `${product.id}:${size.label}`,
            product.category
          );
    return {
      ...size,
      pricePkr: sizePrice,
      comparePricePkr: finalSizeCompare,
    };
  });

  return {
    ...product,
    pricePkr: nextPrice,
    comparePricePkr: nextCompare,
    ...(nextSizes ? { sizes: nextSizes } : {}),
  };
}

function extractFinishTokens(entry: CartItem): string[] {
  const tokens: string[] = [];
  const haystack = `${entry.product.series || ''} ${entry.product.title} ${
    entry.selectedModelCode || ''
  } ${entry.selectedColor || ''}`.toUpperCase();

  const seriesTokens = ['SSPG', 'SSPS', 'SSPD', 'SSDS', 'MSS', 'SSD', 'CS', 'SS', 'MS'];
  for (const tok of seriesTokens) {
    if (new RegExp(`\\b${tok}\\b|\\-${tok}\\b`).test(haystack)) {
      tokens.push(`SERIES:${tok}`);
      break;
    }
  }

  if (entry.selectedColor) {
    tokens.push(`COLOR:${entry.selectedColor.trim().toLowerCase()}`);
  }
  return tokens;
}

/**
 * Dynamic bundle discount calculation for bridal giftsets and matching kitchenware items.
 */
export function computeCartBundleDiscount(cart: CartItem[]): CartBundleSummary {
  const rawSubtotalPkr = cart.reduce(
    (sum, item) => sum + (item.unitPricePkr ?? item.product.pricePkr) * item.quantity,
    0
  );
  const totalUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (totalUnits === 0 || rawSubtotalPkr <= 0) {
    return {
      ruleType: 'none',
      isUnlocked: false,
      discountPercent: 0,
      discountAmountPkr: 0,
      rawSubtotalPkr: 0,
      discountedSubtotalPkr: 0,
      progressPercent: 0,
      bannerTitle: 'Bridal & Matching Kitchenware Bundle Rewards',
      bannerSubtitle:
        'Pair a Bridal Giftset with matching flasks, hotpots, or coolers to unlock up to 10% OFF automatically.',
      potentialSavingsPkr: 0,
    };
  }

  const hasGiftset = cart.some((item) => item.product.category === 'Giftsets');
  const uniqueCategories = new Set(cart.map((item) => item.product.category));

  const finishCountMap = new Map<string, number>();
  for (const item of cart) {
    for (const tok of extractFinishTokens(item)) {
      finishCountMap.set(tok, (finishCountMap.get(tok) || 0) + item.quantity);
    }
  }
  const hasMatchingFinishPair = Array.from(finishCountMap.values()).some(
    (count) => count >= 2
  );

  // Tier 3: Bridal Giftset + 1 or more additional kitchenware items (or 2+ Giftsets) => 10% OFF
  if (hasGiftset && totalUnits >= 2) {
    const discountPercent = 10;
    const discountAmountPkr = Math.round((rawSubtotalPkr * discountPercent) / 100);
    return {
      ruleType: 'bridal-combo',
      isUnlocked: true,
      discountPercent,
      discountAmountPkr,
      rawSubtotalPkr,
      discountedSubtotalPkr: Math.max(0, rawSubtotalPkr - discountAmountPkr),
      progressPercent: 100,
      bannerTitle: 'Bridal Giftset Bundle Applied (10% OFF)',
      bannerSubtitle:
        'Maximum bridal & kitchenware bundle savings unlocked automatically on your bag.',
      nextUnlockHint: 'Maximum 10% bundle tier active',
      potentialSavingsPkr: discountAmountPkr,
    };
  }

  // Tier 2: Multi-category matching kitchenware combo (2+ categories & 2+ items) => 8% OFF
  if (uniqueCategories.size >= 2 && totalUnits >= 2) {
    const discountPercent = 8;
    const discountAmountPkr = Math.round((rawSubtotalPkr * discountPercent) / 100);
    return {
      ruleType: 'matching-kitchenware',
      isUnlocked: true,
      discountPercent,
      discountAmountPkr,
      rawSubtotalPkr,
      discountedSubtotalPkr: Math.max(0, rawSubtotalPkr - discountAmountPkr),
      progressPercent: 85,
      bannerTitle: 'Matching Kitchenware Bundle Applied (8% OFF)',
      bannerSubtitle: `${uniqueCategories.size} Thermex departments combined — add any Bridal Giftset to upgrade to 10% OFF.`,
      nextUnlockHint: 'Add any Bridal Giftset for 10% OFF',
      potentialSavingsPkr: discountAmountPkr,
    };
  }

  // Tier 1: Twin / same-finish pair (2+ units within one department) => 5% OFF
  if (totalUnits >= 2) {
    const discountPercent = 5;
    const discountAmountPkr = Math.round((rawSubtotalPkr * discountPercent) / 100);
    return {
      ruleType: 'multi-item-tier',
      isUnlocked: true,
      discountPercent,
      discountAmountPkr,
      rawSubtotalPkr,
      discountedSubtotalPkr: Math.max(0, rawSubtotalPkr - discountAmountPkr),
      progressPercent: 68,
      bannerTitle: hasMatchingFinishPair
        ? 'Matching Finish Pair Bundle Applied (5% OFF)'
        : 'Multi-Item Bundle Discount Applied (5% OFF)',
      bannerSubtitle:
        'Mix another Thermex category for 8% OFF or add a Bridal Giftset for 10% OFF.',
      nextUnlockHint: 'Add a different category (8%) or Giftset (10%)',
      potentialSavingsPkr: discountAmountPkr,
    };
  }

  // Single item: Dynamic progress toward first / bridal bundle unlock
  if (hasGiftset) {
    const projectedSavings = Math.round(rawSubtotalPkr * 0.1);
    return {
      ruleType: 'none',
      isUnlocked: false,
      discountPercent: 0,
      discountAmountPkr: 0,
      rawSubtotalPkr,
      discountedSubtotalPkr: rawSubtotalPkr,
      progressPercent: 60,
      bannerTitle: 'Bridal Giftset Bundle: Add 1 Item for 10% OFF',
      bannerSubtitle:
        'Pair your giftset with a matching Thermex™ Flask, Hotpot, or Cooler to save 10% across your entire order.',
      nextUnlockHint: '1 more item unlocks 10% OFF',
      potentialSavingsPkr: projectedSavings,
    };
  }

  const projectedSavings = Math.round(rawSubtotalPkr * 0.08);
  return {
    ruleType: 'none',
    isUnlocked: false,
    discountPercent: 0,
    discountAmountPkr: 0,
    rawSubtotalPkr,
    discountedSubtotalPkr: rawSubtotalPkr,
    progressPercent: 40,
    bannerTitle: 'Unlock 5%–10% Matching Kitchenware Bundle Savings',
    bannerSubtitle:
      'Add a matching item (5% OFF), pair another department (8% OFF), or include a Bridal Giftset (10% OFF).',
    nextUnlockHint: 'Add 1 matching item to unlock',
    potentialSavingsPkr: projectedSavings,
  };
}
