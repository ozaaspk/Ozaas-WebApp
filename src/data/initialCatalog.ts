import {
  CODOrder,
  KarachiAreaOption,
  Product,
  ProductCategory,
  StorefrontFilter,
} from '../types/store';
import { THERMEX_PRODUCTS } from './thermexCatalog';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Water Coolers',
  'Insulated Hotpots',
  'Vacuum Flasks',
  'Giftsets',
];

export const STOREFRONT_FILTERS: StorefrontFilter[] = [
  'All',
  'Water Coolers',
  'Insulated Hotpots',
  'Vacuum Flasks',
  'Giftsets',
];

const CATEGORY_ORDER_INDEX: Record<ProductCategory, number> = {
  'Water Coolers': 0,
  'Insulated Hotpots': 1,
  'Vacuum Flasks': 2,
  Giftsets: 3,
};

export const KARACHI_AREA_OPTIONS: KarachiAreaOption[] = [
  { label: 'North Karachi (Sector 7D / 11A / 11B)', distanceKm: 2.5 },
  { label: 'North Nazimabad (Blocks A–N)', distanceKm: 6 },
  { label: 'Nazimabad & Federal B Area', distanceKm: 9 },
  { label: 'Scheme 33 & Super Highway', distanceKm: 13 },
  { label: 'Gulshan-e-Iqbal & Gulistan-e-Johar', distanceKm: 14 },
  { label: 'PECHS & Bahadurabad', distanceKm: 17 },
  { label: 'Tariq Road & Saddar', distanceKm: 19 },
  { label: 'Malir & Shah Faisal', distanceKm: 23 },
  { label: 'Clifton & DHA (Phases 1–8)', distanceKm: 26 },
  { label: 'Korangi & Landhi', distanceKm: 29 },
  { label: 'All-Pakistan & International Delivery', distanceKm: 45, outsideKarachi: true },
];

export const KARACHI_AREAS = KARACHI_AREA_OPTIONS.map((a) => a.label);

export const OZAAS_WHATSAPP_NUMBER = '923376188887';
export const OZAAS_WHATSAPP_DISPLAY = '+92 337 6188887';

export const INITIAL_PRODUCTS: Product[] = [...THERMEX_PRODUCTS].sort(
  (a, b) =>
    (CATEGORY_ORDER_INDEX[a.category] ?? 99) -
    (CATEGORY_ORDER_INDEX[b.category] ?? 99)
);

export const INITIAL_ORDERS: CODOrder[] = [
  {
    id: 'OZ-2041',
    customerName: 'Ayesha Siddiqui',
    mobileNumber: '0321-2489102',
    karachiArea: 'Lahore, Punjab (All-Pakistan COD)',
    distanceKm: 1200,
    streetAddress: 'House 42-B, Street 11, Gulberg III, Lahore',
    items: [
      {
        productId: 'thermex-ms-t1',
        title: 'Model T1 Vacuum Flask (1 Ltr)',
        pricePkr: 1899,
        quantity: 1,
        image: '/assets/thermex/ms_t1.jpg',
      },
      {
        productId: 'thermex-tc001-cs',
        title: 'Copper Water Cooler (11 Ltr)',
        pricePkr: 4299,
        quantity: 1,
        image: '/assets/thermex/tc001_cs_copper.jpg',
      },
    ],
    subtotalPkr: 6198,
    deliveryFeePkr: 550,
    totalPkr: 6748,
    status: 'Pending',
    createdAt: '2026-12-02T14:20:00Z',
  },
  {
    id: 'OZ-2040',
    customerName: 'Bilal Ahmed Khan',
    mobileNumber: '0300-8291044',
    karachiArea: 'North Nazimabad (Blocks A–N)',
    distanceKm: 6,
    streetAddress: 'Flat 304, Emerald Residency, Shahrah-e-Sher Shah Suri',
    items: [
      {
        productId: 'thermex-giftset-v2-sspg',
        title: 'Mirror Gold Giftset (4 / 5 Pcs) (Mirror Gold Black-Trim · 5 Pcs Set)',
        pricePkr: 15899,
        quantity: 1,
        image: '/assets/thermex/tgs2_5_sspg_black.jpg',
      },
    ],
    subtotalPkr: 15899,
    deliveryFeePkr: 160,
    totalPkr: 16059,
    status: 'Delivered',
    createdAt: '2026-12-01T11:10:00Z',
  },
];
