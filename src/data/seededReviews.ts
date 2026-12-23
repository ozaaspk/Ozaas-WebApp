import karachiUnboxImg from '../assets/images/review_unbox_karachi_tea_1797230177805.webp';
import dubaiUnboxImg from '../assets/images/review_unbox_dubai_copper_1797230178535.webp';
import londonUnboxImg from '../assets/images/review_unbox_london_cooler_1797230178417.webp';
import torontoUnboxImg from '../assets/images/review_unbox_toronto_giftset_1797230178899.webp';
import { CustomerReview } from '../types/store';

export const SEEDED_UNBOXING_PHOTO_OVERRIDES: Record<string, string> = {
  'rev-karachi': karachiUnboxImg,
  'rev-dubai': dubaiUnboxImg,
  'rev-london': londonUnboxImg,
  'rev-toronto': torontoUnboxImg,
};

export const INITIAL_CUSTOMER_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-karachi',
    productId: 'thermex-ss-t1',
    productTitle: 'Model T1 Brushed Steel Flask (1 Ltr)',
    reviewerName: 'Hina Farooq',
    location: 'Gulshan-e-Iqbal, Karachi, Pakistan',
    rating: 5,
    comment:
      'Ordered in the morning via Cash on Delivery and received at my doorstep the same afternoon with sealed bubble-wrap protection. Keeps doodh patti chai steaming hot well past 18 hours.',
    photos: [karachiUnboxImg],
    caption: 'Delivered same-day in Karachi · Brushed SS 1 Ltr unboxed',
    verifiedPurchase: true,
    orderId: 'OZ-1984',
    dateLabel: 'November 2026',
    createdAt: '2026-11-24T10:15:00.000Z',
  },
  {
    id: 'rev-dubai',
    productId: 'thermex-giftset-v2-cs',
    productTitle: 'Copper Giftset (4 / 5 Pcs)',
    reviewerName: 'Tariq Al-Mansoor',
    location: 'Jumeirah Village, Dubai, UAE',
    rating: 5,
    comment:
      'Arrived in Dubai via air parcel double-boxed with zero scratches on the Satin Copper shells. Heavy-gauge stainless interiors hold biryani and chilled drinks cleanly throughout family Friday gatherings.',
    photos: [dubaiUnboxImg],
    caption: 'Dubai unboxing · Matched Copper Cooler & Casserole Set',
    verifiedPurchase: true,
    orderId: 'OZ-1992',
    dateLabel: 'November 2026',
    createdAt: '2026-11-26T14:20:00.000Z',
  },
  {
    id: 'rev-london',
    productId: 'thermex-tc001-ss',
    productTitle: 'Water Cooler (11 Ltr)',
    reviewerName: 'Sadia Rahman',
    location: 'Ilford, London, United Kingdom',
    rating: 5,
    comment:
      'Ordered for our London home events — crisp brushed steel exterior, zero tap dripping even after continuous pours, and solid lid seal. Packing easily survived international transit.',
    photos: [londonUnboxImg],
    caption: 'London kitchen unboxing · 11 Ltr Stainless Dispenser Cooler',
    verifiedPurchase: true,
    orderId: 'OZ-1951',
    dateLabel: 'October 2026',
    createdAt: '2026-10-18T11:45:00.000Z',
  },
  {
    id: 'rev-toronto',
    productId: 'thermex-giftset-v2-sspg',
    productTitle: 'Mirror Gold Giftset (4 / 5 Pcs)',
    reviewerName: 'Zainab & Omar Qureshi',
    location: 'Mississauga, Toronto, Canada',
    rating: 5,
    comment:
      'Bought the Mirror Gold & Matte Black bridal set for our new home in Toronto. Every piece nested inside molded foam and matches our formal dining service effortlessly.',
    photos: [torontoUnboxImg],
    caption: 'Toronto parcel reveal · Foam-cradled 5-Piece Gold Set',
    verifiedPurchase: true,
    orderId: 'OZ-2009',
    dateLabel: 'November 2026',
    createdAt: '2026-11-29T16:10:00.000Z',
  },
  {
    id: 'rev-riyadh',
    productId: 'thermex-giftset-v1-cs',
    productTitle: 'Metallic Giftset (4 / 5 Pcs)',
    reviewerName: 'Faisal Al-Harbi',
    location: 'Al-Olaya, Riyadh, Saudi Arabia',
    rating: 5,
    comment:
      'Used daily for majlis Arabic qahwa and weekend kabsa serving in Riyadh. The 11 Ltr cooler stays cold all day and the black-gold trim still shines after dozens of washes.',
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
    productTitle: 'Copper Hotpot Set',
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

const SEEDED_BY_ID = new Map(INITIAL_CUSTOMER_REVIEWS.map((r) => [r.id, r]));

export function hydrateReviewMedia(review: CustomerReview): CustomerReview {
  const override = SEEDED_UNBOXING_PHOTO_OVERRIDES[review.id];
  const seeded = SEEDED_BY_ID.get(review.id);
  if (!override && !seeded) return review;
  return {
    ...review,
    ...(seeded
      ? {
          productTitle: seeded.productTitle,
          caption: seeded.caption,
          comment: seeded.comment,
        }
      : {}),
    photos: override ? [override, ...(review.photos || []).slice(1)] : review.photos,
  };
}
