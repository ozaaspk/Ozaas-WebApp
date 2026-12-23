import fs from 'node:fs';
import path from 'node:path';
import type { CustomerReview } from '../src/types/store.ts';
import { THERMEX_PRODUCTS } from '../src/data/thermexCatalog.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const REVIEWS_FILE_PATH = path.join(DATA_DIR, 'customer-reviews.json');

const SEED_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-karachi',
    productId: 'thermex-ss-t1',
    productTitle: 'Thermex Series SS – Model T1 Vacuum Flask (1.0L)',
    reviewerName: 'Hina Farooq',
    location: 'Gulshan-e-Iqbal, Karachi, Pakistan',
    rating: 5,
    comment:
      'Ordered in the morning via Cash on Delivery and received at my doorstep the same afternoon with sealed bubble-wrap protection. Keeps doodh patti chai steaming hot well past 18 hours.',
    photos: ['/assets/thermex/ss_t1.jpg.webp'],
    caption: 'Delivered same-day in Karachi · Brushed SS 1.0L unboxed',
    verifiedPurchase: true,
    orderId: 'OZ-1984',
    dateLabel: 'November 2026',
    createdAt: '2026-11-24T10:15:00.000Z',
  },
  {
    id: 'rev-dubai',
    productId: 'thermex-giftset-v2-cs',
    productTitle: 'Thermex TGS002 Series CS Copper Giftset (4 / 5 Pcs)',
    reviewerName: 'Tariq Al-Mansoor',
    location: 'Jumeirah Village, Dubai, UAE',
    rating: 5,
    comment:
      'Arrived in Dubai via air parcel double-boxed with zero scratches on the Satin Copper shells. Heavy-gauge stainless interiors hold biryani and chilled drinks cleanly throughout family Friday gatherings.',
    photos: ['/assets/thermex/tgs2_5_cs_blackgold.jpg.webp'],
    caption: 'Dubai unboxing · Matched Copper Cooler & Casserole Set',
    verifiedPurchase: true,
    orderId: 'OZ-1992',
    dateLabel: 'November 2026',
    createdAt: '2026-11-26T14:20:00.000Z',
  },
  {
    id: 'rev-london',
    productId: 'thermex-tc001-ss',
    productTitle: 'Thermex TC001 Series SS Water Cooler (11.0L)',
    reviewerName: 'Sadia Rahman',
    location: 'Ilford, London, United Kingdom',
    rating: 5,
    comment:
      'Ordered for our London home events — crisp brushed steel exterior, zero tap dripping even after continuous pours, and solid lid seal. Packing easily survived international transit.',
    photos: ['/assets/thermex/tc001_ss_steel.jpg.webp'],
    caption: 'London kitchen unboxing · 11.0L Stainless Dispenser Cooler',
    verifiedPurchase: true,
    orderId: 'OZ-1951',
    dateLabel: 'October 2026',
    createdAt: '2026-10-18T11:45:00.000Z',
  },
  {
    id: 'rev-toronto',
    productId: 'thermex-giftset-v2-sspg',
    productTitle: 'Thermex TGS002 Series SSPG Mirror Gold Giftset',
    reviewerName: 'Zainab & Omar Qureshi',
    location: 'Mississauga, Toronto, Canada',
    rating: 5,
    comment:
      'Bought the Mirror Gold & Matte Black bridal set for our new home in Toronto. Every piece nested inside molded foam and matches our formal dining service effortlessly.',
    photos: ['/assets/thermex/tgs2_5_sspg_black.jpg.webp'],
    caption: 'Toronto parcel reveal · Foam-cradled 5-Piece Gold Set',
    verifiedPurchase: true,
    orderId: 'OZ-2009',
    dateLabel: 'November 2026',
    createdAt: '2026-11-29T16:10:00.000Z',
  },
  {
    id: 'rev-riyadh',
    productId: 'thermex-giftset-v1-cs',
    productTitle: 'Thermex TGS001 Series CS Copper Giftset (11.0L)',
    reviewerName: 'Faisal Al-Harbi',
    location: 'Al-Olaya, Riyadh, Saudi Arabia',
    rating: 5,
    comment:
      'Used daily for majlis Arabic qahwa and weekend kabsa serving in Riyadh. The 11.0L cooler stays cold all day and the black-gold trim still shines after dozens of washes.',
    photos: ['/assets/thermex/tgs1_5_cs_blackgold.jpg.webp'],
    caption: 'Riyadh delivery · TGS001 5-Pcs Black-Gold Edition',
    verifiedPurchase: true,
    orderId: 'OZ-1970',
    dateLabel: 'October 2026',
    createdAt: '2026-10-22T09:30:00.000Z',
  },
  {
    id: 'rev-lahore',
    productId: 'thermex-hp3-cs',
    productTitle: 'Thermex Series CS 3-Pcs Copper Hotpot Set (S + M + L)',
    reviewerName: 'Kamran Qureshi',
    location: 'DHA Phase 5, Lahore, Pakistan',
    rating: 5,
    comment:
      'Reached Lahore in two days on open-box Cash on Delivery. All three sizes nest tightly for rotis, haleem, and pulao, keeping dinner warm without drying anything out.',
    photos: ['/assets/thermex/hp3_cs_copper.jpg.webp'],
    caption: 'Lahore COD check · 3-Pcs Satin Copper Hotpots',
    verifiedPurchase: true,
    orderId: 'OZ-2038',
    dateLabel: 'December 2026',
    createdAt: '2026-12-03T12:00:00.000Z',
  },
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\x00-\x1F\x7F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isSafeReviewPhoto(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 480_000) return false;
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..')) {
    return true;
  }
  return /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(
    trimmed
  );
}

export function readReviews(productId?: string): CustomerReview[] {
  ensureDataDir();
  let list: CustomerReview[] = SEED_REVIEWS;

  try {
    if (fs.existsSync(REVIEWS_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(REVIEWS_FILE_PATH, 'utf8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        list = parsed.filter(
          (item): item is CustomerReview =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.productId === 'string' &&
            typeof item.reviewerName === 'string' &&
            typeof item.comment === 'string' &&
            typeof item.rating === 'number'
        );
      }
    } else {
      writeReviewsFile(SEED_REVIEWS);
    }
  } catch {
    list = SEED_REVIEWS;
  }

  const sorted = [...list].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  if (productId && productId.trim()) {
    return sorted.filter((r) => r.productId === productId.trim());
  }
  return sorted;
}

function writeReviewsFile(reviews: CustomerReview[]): void {
  ensureDataDir();
  const tmpPath = `${REVIEWS_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(reviews, null, 2), 'utf8');
  fs.renameSync(tmpPath, REVIEWS_FILE_PATH);
}

export function createCustomerReview(input: {
  productId?: unknown;
  productTitle?: unknown;
  reviewerName?: unknown;
  location?: unknown;
  rating?: unknown;
  comment?: unknown;
  photos?: unknown;
  orderId?: unknown;
}): CustomerReview {
  const productId = sanitizeText(input.productId, 80);
  const matchedProduct = THERMEX_PRODUCTS.find((p) => p.id === productId);
  const productTitle =
    matchedProduct?.title ||
    sanitizeText(input.productTitle, 140) ||
    'Thermex™ Kitchenware Product';

  if (!productId) {
    throw new Error('Please choose a Thermex product to review.');
  }

  const reviewerName = sanitizeText(input.reviewerName, 70);
  if (reviewerName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }

  const location = sanitizeText(input.location, 100) || 'Pakistan';
  const comment = sanitizeText(input.comment, 900);
  if (comment.length < 8) {
    throw new Error('Please write at least a brief comment about the product.');
  }

  const ratingNum = Math.round(Number(input.rating));
  if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    throw new Error('Please select a star rating between 1 and 5.');
  }

  const rawPhotos = Array.isArray(input.photos) ? input.photos : [];
  const photos = rawPhotos
    .filter(isSafeReviewPhoto)
    .slice(0, 3);

  const rawOrderId = sanitizeText(input.orderId, 24).toUpperCase().replace(/^#/, '');
  const validOrderId = /^OZ-\d{3,8}$/.test(rawOrderId) ? rawOrderId : undefined;

  const now = new Date();
  const dateLabel = now.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const newReview: CustomerReview = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId,
    productTitle,
    reviewerName,
    location,
    rating: ratingNum,
    comment,
    photos,
    caption:
      photos.length > 0
        ? `${location} · Customer photo (${photos.length})`
        : `${location} · Customer review`,
    verifiedPurchase: Boolean(validOrderId),
    ...(validOrderId ? { orderId: validOrderId } : {}),
    dateLabel,
    createdAt: now.toISOString(),
  };

  const existing = readReviews();
  const updated = [newReview, ...existing].slice(0, 400);
  writeReviewsFile(updated);

  return newReview;
}
