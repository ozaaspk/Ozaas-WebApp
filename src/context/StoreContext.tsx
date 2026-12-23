import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { INITIAL_ORDERS, INITIAL_PRODUCTS } from '../data/initialCatalog';
import {
  applyCharmPricingToProduct,
  computeCartBundleDiscount,
  toCharmPrice99,
} from '../utils/pricing';
import {
  cleanLocationDisplayLabel,
  estimateProductUnitWeightKg,
  KARACHI_HUB_COORDINATES,
  KARACHI_NEIGHBORHOODS,
  resolveDestinationCourierProfile,
} from '../data/karachiAreas';
import {
  INITIAL_CUSTOMER_REVIEWS,
  hydrateReviewMedia,
} from '../data/seededReviews';
import {
  CartBundleSummary,
  CartItem,
  CODOrder,
  CustomerLocationState,
  CustomerReview,
  DeliveryConfigState,
  DeliveryQuote,
  OrderStatus,
  Product,
  ProductCategory,
  ProductColorOption,
  ProductSelection,
  ProductSizeOption,
  StockStatus,
  WishlistItem,
} from '../types/store';

export interface CatalogOverrideRecord {
  id: string;
  deleted?: boolean;
  isCustom?: boolean;
  title?: string;
  category?: ProductCategory;
  pricePkr?: number;
  comparePricePkr?: number | null;
  stockStatus?: StockStatus;
  capacityOrSpec?: string;
  description?: string;
  image?: string;
  createdAt?: string;
  updatedAt?: string;
}

const PRODUCTS_STORAGE_KEY = 'ozaas_store_products_v15';
const PREVIOUS_PRODUCTS_STORAGE_KEYS = [
  'ozaas_store_products_v14',
  'ozaas_store_products_v13',
  'ozaas_store_products_v12',
  'ozaas_store_products_v11',
  'ozaas_store_products_v10',
  'ozaas_store_products_v9',
  'ozaas_store_products_v8',
  'ozaas_store_products_v7',
  'ozaas_store_products_v6',
  'ozaas_store_products_v5',
  'ozaas_store_products_v4',
  'ozaas_store_products_v3',
];
const ORDERS_STORAGE_KEY = 'ozaas_store_orders_v4';
const CART_STORAGE_KEY = 'ozaas_store_cart_v2';
const WISHLIST_STORAGE_KEY = 'ozaas_store_wishlist_v1';
const LOCATION_STORAGE_KEY = 'ozaas_customer_location_v1';
const REVIEWS_STORAGE_KEY = 'ozaas_customer_reviews_v1';

const DEFAULT_DELIVERY_STATE: DeliveryConfigState = {
  current_petrol_price_pkr: 311,
  bike_fuel_average_km_per_liter: 40,
  maintenance_and_rider_margin_per_km: 12,
  base_fare_pkr: 100,
  free_base_distance_km: 3,
  max_karachi_distance_km: 35,
  nationwide_courier_fee_pkr: 350,
  international_shipping_fee_pkr: 4500,
  fuel_cost_per_km: 7.78,
  total_per_km_rate: 19.78,
};

function estimateRoadKmLocal(lat: number, lng: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat - KARACHI_HUB_COORDINATES.lat);
  const dLng = toRad(lng - KARACHI_HUB_COORDINATES.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(KARACHI_HUB_COORDINATES.lat)) *
      Math.cos(toRad(lat)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((earthRadiusKm * c * 1.32).toFixed(1));
}

export function computeLocalDeliveryQuote(
  distanceKm: number,
  config: DeliveryConfigState,
  outsideKarachi = false,
  deliveryZone?: 'local' | 'nationwide' | 'international',
  options?: {
    areaLabel?: string;
    cartWeightKg?: number;
  }
): DeliveryQuote {
  const normalizedDistance = Number(Math.max(0, distanceKm).toFixed(1));
  const cartWeightKg = options?.cartWeightKg ?? 0;
  const effectiveWeightKg =
    Number.isFinite(cartWeightKg) && cartWeightKg > 0
      ? Number(cartWeightKg.toFixed(1))
      : 1;
  const fuelPerKm =
    config.current_petrol_price_pkr / config.bike_fuel_average_km_per_liter;
  const totalRatePerKm =
    fuelPerKm + config.maintenance_and_rider_margin_per_km;

  let zone: 'local' | 'nationwide' | 'international' = deliveryZone || 'local';
  if (!deliveryZone) {
    if (normalizedDistance > 1800) {
      zone = 'international';
    } else if (outsideKarachi || normalizedDistance > config.max_karachi_distance_km) {
      zone = 'nationwide';
    } else {
      zone = 'local';
    }
  }

  const profile = resolveDestinationCourierProfile(zone, options?.areaLabel);

  if (zone === 'international') {
    const adminBase = Number(config.international_shipping_fee_pkr ?? 4500);
    const scaleFactor = adminBase / 4500;
    const extraKg = Math.max(0, Math.ceil(effectiveWeightKg - 2));
    const weightAddPkr = Math.min(3600, extraKg * 600);
    const scaledBase = Math.round(profile.baseRatePkr * scaleFactor);
    const fee =
      adminBase <= 0 ? 0 : Math.round((scaledBase + weightAddPkr) / 10) * 10;
    return {
      deliverable: true,
      delivery_zone: 'international',
      delivery_tier_label: profile.tierLabel,
      estimated_days: profile.estimatedDays,
      parcel_weight_kg: effectiveWeightKg,
      distance_km: normalizedDistance,
      base_fare_pkr: config.base_fare_pkr,
      free_base_distance_km: config.free_base_distance_km,
      extra_km: 0,
      current_petrol_price_pkr: config.current_petrol_price_pkr,
      fuel_cost_per_km: Number(fuelPerKm.toFixed(2)),
      total_per_km_rate: Number(totalRatePerKm.toFixed(2)),
      total_delivery_fee_pkr: fee,
    };
  }

  if (zone === 'nationwide') {
    const adminBase = Number(config.nationwide_courier_fee_pkr ?? 350);
    const scaleFactor = adminBase / 350;
    const extraKg = Math.max(0, Math.ceil(effectiveWeightKg - 2));
    const weightAddPkr = Math.min(350, extraKg * 50);
    const scaledBase = Math.round(profile.baseRatePkr * scaleFactor);
    const fee =
      adminBase <= 0 ? 0 : Math.round((scaledBase + weightAddPkr) / 10) * 10;
    return {
      deliverable: true,
      delivery_zone: 'nationwide',
      delivery_tier_label: profile.tierLabel,
      estimated_days: profile.estimatedDays,
      parcel_weight_kg: effectiveWeightKg,
      distance_km: normalizedDistance,
      base_fare_pkr: config.base_fare_pkr,
      free_base_distance_km: config.free_base_distance_km,
      extra_km: 0,
      current_petrol_price_pkr: config.current_petrol_price_pkr,
      fuel_cost_per_km: Number(fuelPerKm.toFixed(2)),
      total_per_km_rate: Number(totalRatePerKm.toFixed(2)),
      total_delivery_fee_pkr: fee,
    };
  }

  let extraKm = 0;
  let rawFee = config.base_fare_pkr;
  if (normalizedDistance > config.free_base_distance_km) {
    extraKm = Number(
      (normalizedDistance - config.free_base_distance_km).toFixed(1)
    );
    rawFee = config.base_fare_pkr + extraKm * totalRatePerKm;
  }

  if (effectiveWeightKg > 6) {
    rawFee += 50;
  }

  return {
    deliverable: true,
    delivery_zone: 'local',
    delivery_tier_label: profile.tierLabel,
    estimated_days: profile.estimatedDays,
    parcel_weight_kg: effectiveWeightKg,
    distance_km: normalizedDistance,
    base_fare_pkr: config.base_fare_pkr,
    free_base_distance_km: config.free_base_distance_km,
    extra_km: extraKm,
    current_petrol_price_pkr: config.current_petrol_price_pkr,
    fuel_cost_per_km: Number(fuelPerKm.toFixed(2)),
    total_per_km_rate: Number(totalRatePerKm.toFixed(2)),
    total_delivery_fee_pkr: Math.round(rawFee / 10) * 10,
  };
}

interface StoreContextValue {
  products: Product[];
  orders: CODOrder[];
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  bundleSummary: CartBundleSummary;
  wishlist: WishlistItem[];
  wishlistCount: number;
  isWishlistOpen: boolean;
  openWishlistDrawer: () => void;
  closeWishlistDrawer: () => void;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (product: Product, selection?: ProductSelection) => boolean;
  removeFromWishlist: (productId: string) => void;
  clearWishlist: () => void;
  deliveryConfig: DeliveryConfigState;
  customerLocation: CustomerLocationState | null;
  deliveryQuote: DeliveryQuote;
  isCalculatingDelivery: boolean;
  isLocationModalOpen: boolean;
  openLocationModal: () => void;
  closeLocationModal: () => void;
  confirmCustomerLocation: (loc: Omit<CustomerLocationState, 'confirmed'>) => void;
  refreshDeliveryConfig: () => Promise<void>;
  updateDeliveryConfigOnServer: (
    token: string,
    updates: Partial<DeliveryConfigState>
  ) => Promise<DeliveryConfigState>;
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addToCart: (
    product: Product,
    quantity?: number,
    selection?: ProductSelection
  ) => void;
  updateCartQuantity: (variantKeyOrProductId: string, quantity: number) => void;
  removeFromCart: (variantKeyOrProductId: string) => void;
  clearCart: () => void;
  isInCart: (productId: string, variantKey?: string) => boolean;
  getCartQuantity: (productId: string, variantKey?: string) => number;
  placeCODOrder: (details: {
    customerName: string;
    mobileNumber: string;
    karachiArea: string;
    deliveryFeePkr: number;
    streetAddress: string;
    notes?: string;
  }) => CODOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  resetCatalogToDefaults: () => void;
  setStoreAdminToken: (token: string | null) => void;
  refreshAdminSyncedOrders: (token: string) => Promise<void>;
  mergeExternalOrders: (incomingOrders: CODOrder[]) => void;
  reviews: CustomerReview[];
  reviewsLoading: boolean;
  submitProductReview: (input: {
    productId: string;
    productTitle: string;
    reviewerName: string;
    location: string;
    rating: number;
    comment: string;
    photos: string[];
    orderId?: string;
  }) => Promise<CustomerReview>;
  getProductReviewStats: (productId: string) => {
    avgRating: number;
    count: number;
    productReviews: CustomerReview[];
  };
}

const StoreContext = createContext<StoreContextValue | null>(null);

function safeReadStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function buildCartVariantKey(
  productId: string,
  selection?: ProductSelection
): string {
  const colorPart = (selection?.selectedModelCode || selection?.selectedColor || '')
    .trim()
    .toLowerCase();
  const sizePart = (selection?.selectedSize || '').trim().toLowerCase();
  if (!colorPart && !sizePart) return productId;
  return `${productId}__${colorPart}__${sizePart}`;
}

export function resolveVariantImage(
  product: Product,
  activeColor?: ProductColorOption,
  activeSize?: ProductSizeOption
): string {
  if (activeSize?.colorImages) {
    const codeKey = activeColor?.modelCode;
    const nameKey = activeColor?.name;
    if (codeKey && activeSize.colorImages[codeKey]) {
      return activeSize.colorImages[codeKey];
    }
    if (nameKey && activeSize.colorImages[nameKey]) {
      return activeSize.colorImages[nameKey];
    }
  }
  return activeColor?.image || activeSize?.image || product.image;
}

const VALID_CATEGORIES = new Set<string>([
  'Water Coolers',
  'Insulated Hotpots',
  'Vacuum Flasks',
  'Giftsets',
]);

const CATEGORY_PRIORITY: Record<string, number> = {
  'Water Coolers': 0,
  'Insulated Hotpots': 1,
  'Vacuum Flasks': 2,
  Giftsets: 3,
};

function sortByDepartmentPriority(list: Product[]): Product[] {
  return [...list].sort(
    (a, b) =>
      (CATEGORY_PRIORITY[a.category] ?? 99) -
      (CATEGORY_PRIORITY[b.category] ?? 99)
  );
}

function mergeProductsWithOverrides(
  serverOverrides: Record<string, CatalogOverrideRecord>,
  firestoreOverrides: Record<string, CatalogOverrideRecord>,
  localFallback?: Product[]
): Product[] {
  const combined: Record<string, CatalogOverrideRecord> = {
    ...serverOverrides,
  };
  for (const [id, fsRec] of Object.entries(firestoreOverrides)) {
    const srvRec = combined[id];
    const fsTime = fsRec.updatedAt ? new Date(fsRec.updatedAt).getTime() : 0;
    const srvTime = srvRec?.updatedAt ? new Date(srvRec.updatedAt).getTime() : 0;
    if (!srvRec || fsTime >= srvTime) {
      combined[id] = fsRec;
    }
  }

  const baseList =
    localFallback && localFallback.length > 0 ? localFallback : INITIAL_PRODUCTS;
  const seedMap = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
  const baseMap = new Map(baseList.map((p) => [p.id, p]));

  const nextList: Product[] = [];
  const handledIds = new Set<string>();

  for (const seed of INITIAL_PRODUCTS) {
    handledIds.add(seed.id);
    const ov = combined[seed.id];
    if (ov?.deleted) continue;
    const localMatch = baseMap.get(seed.id);
    const base = localMatch
      ? {
          ...seed,
          ...localMatch,
          colors:
            localMatch.colors && localMatch.colors.length > 0
              ? localMatch.colors
              : seed.colors,
          sizes:
            localMatch.sizes && localMatch.sizes.length > 0
              ? localMatch.sizes
              : seed.sizes,
        }
      : seed;

    if (ov) {
      const merged: Product = {
        ...base,
        ...(ov.title ? { title: ov.title } : {}),
        ...(ov.category && VALID_CATEGORIES.has(ov.category)
          ? { category: ov.category }
          : {}),
        ...(typeof ov.pricePkr === 'number' && ov.pricePkr > 0
          ? { pricePkr: ov.pricePkr }
          : {}),
        comparePricePkr:
          ov.comparePricePkr === null
            ? undefined
            : typeof ov.comparePricePkr === 'number' && ov.comparePricePkr > 0
            ? ov.comparePricePkr
            : base.comparePricePkr,
        ...(ov.stockStatus === 'In Stock' || ov.stockStatus === 'Out of Stock'
          ? { stockStatus: ov.stockStatus }
          : {}),
        ...(ov.capacityOrSpec !== undefined
          ? { capacityOrSpec: ov.capacityOrSpec || undefined }
          : {}),
        ...(ov.description ? { description: ov.description } : {}),
        ...(ov.image ? { image: ov.image } : {}),
      };
      nextList.push(applyCharmPricingToProduct(merged));
    } else {
      nextList.push(applyCharmPricingToProduct(base));
    }
  }

  for (const localItem of baseList) {
    if (handledIds.has(localItem.id)) continue;
    if (!localItem.id.startsWith('item-') && !seedMap.has(localItem.id)) continue;
    const ov = combined[localItem.id];
    if (ov?.deleted) continue;
    handledIds.add(localItem.id);
    if (ov) {
      nextList.push(
        applyCharmPricingToProduct({
          ...localItem,
          ...(ov.title ? { title: ov.title } : {}),
          ...(ov.category ? { category: ov.category } : {}),
          ...(typeof ov.pricePkr === 'number' ? { pricePkr: ov.pricePkr } : {}),
          comparePricePkr:
            ov.comparePricePkr === null
              ? undefined
              : ov.comparePricePkr ?? localItem.comparePricePkr,
          ...(ov.stockStatus ? { stockStatus: ov.stockStatus } : {}),
          ...(ov.capacityOrSpec !== undefined
            ? { capacityOrSpec: ov.capacityOrSpec || undefined }
            : {}),
          ...(ov.description ? { description: ov.description } : {}),
          ...(ov.image ? { image: ov.image } : {}),
        })
      );
    } else {
      nextList.push(applyCharmPricingToProduct(localItem));
    }
  }

  for (const [id, ov] of Object.entries(combined)) {
    if (handledIds.has(id) || ov.deleted) continue;
    if (
      (ov.isCustom || id.startsWith('item-')) &&
      ov.title &&
      ov.category &&
      VALID_CATEGORIES.has(ov.category) &&
      typeof ov.pricePkr === 'number' &&
      ov.pricePkr > 0
    ) {
      nextList.push(
        applyCharmPricingToProduct({
          id,
          title: ov.title,
          brand: 'Thermex',
          category: ov.category,
          pricePkr: ov.pricePkr,
          ...(typeof ov.comparePricePkr === 'number' && ov.comparePricePkr > 0
            ? { comparePricePkr: ov.comparePricePkr }
            : {}),
          stockStatus: ov.stockStatus || 'In Stock',
          capacityOrSpec: ov.capacityOrSpec || undefined,
          description:
            ov.description ||
            'Original Thermex™ kitchenware crafted for everyday durability.',
          image: ov.image || '/assets/thermex/tc001_ss_steel.jpg',
          createdAt: ov.createdAt || ov.updatedAt || new Date().toISOString(),
        })
      );
    }
  }

  return sortByDepartmentPriority(nextList);
}

function loadMergedInitialProducts(): Product[] {
  const savedCurrent = safeReadStorage<Product[] | null>(
    PRODUCTS_STORAGE_KEY,
    null
  );
  if (savedCurrent && savedCurrent.length > 0) {
    const initialMap = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
    const mergedSaved = savedCurrent
      .filter(
        (saved) =>
          initialMap.has(saved.id) ||
          (saved.id.startsWith('item-') && VALID_CATEGORIES.has(saved.category))
      )
      .map((saved) => {
        const seed = initialMap.get(saved.id);
        if (!seed) return applyCharmPricingToProduct(saved);
        return applyCharmPricingToProduct({
          ...seed,
          ...saved,
          brand: saved.brand || seed.brand,
          series: saved.series || seed.series,
          colors:
            saved.colors && saved.colors.length > 0 ? saved.colors : seed.colors,
          sizes: saved.sizes && saved.sizes.length > 0 ? saved.sizes : seed.sizes,
        });
      });
    const existingIds = new Set(mergedSaved.map((p) => p.id));
    const missingDefaults = INITIAL_PRODUCTS.filter(
      (p) => !existingIds.has(p.id)
    );
    return sortByDepartmentPriority([...mergedSaved, ...missingDefaults]);
  }

  // Migrate only admin-added custom products (item-*) in active Thermex categories
  for (const legacyKey of PREVIOUS_PRODUCTS_STORAGE_KEYS) {
    const legacy = safeReadStorage<Product[] | null>(legacyKey, null);
    if (legacy && legacy.length > 0) {
      const customCreated = legacy
        .filter((p) => p.id.startsWith('item-') && VALID_CATEGORIES.has(p.category))
        .map(applyCharmPricingToProduct);
      return sortByDepartmentPriority([...customCreated, ...INITIAL_PRODUCTS]);
    }
  }

  return INITIAL_PRODUCTS;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [products, setProducts] = useState<Product[]>(loadMergedInitialProducts);
  const [orders, setOrders] = useState<CODOrder[]>(() =>
    safeReadStorage<CODOrder[]>(ORDERS_STORAGE_KEY, INITIAL_ORDERS)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadStorage<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() =>
    safeReadStorage<WishlistItem[]>(WISHLIST_STORAGE_KEY, [])
  );
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [reviews, setReviews] = useState<CustomerReview[]>(() => {
    const cached = safeReadStorage<CustomerReview[] | null>(
      REVIEWS_STORAGE_KEY,
      null
    );
    if (cached && cached.length > 0) {
      return cached.map(hydrateReviewMedia);
    }
    return INITIAL_CUSTOMER_REVIEWS;
  });
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [deliveryConfig, setDeliveryConfig] = useState<DeliveryConfigState>(
    DEFAULT_DELIVERY_STATE
  );

  const [customerLocation, setCustomerLocation] =
    useState<CustomerLocationState | null>(() => {
      const saved = safeReadStorage<CustomerLocationState | null>(
        LOCATION_STORAGE_KEY,
        null
      );
      if (
        saved &&
        typeof saved.areaLabel === 'string' &&
        typeof saved.lat === 'number' &&
        typeof saved.lng === 'number' &&
        saved.confirmed
      ) {
        return {
          ...saved,
          areaLabel: cleanLocationDisplayLabel(saved.areaLabel),
          formattedAddress: cleanLocationDisplayLabel(saved.formattedAddress),
        };
      }
      return null;
    });

  const cartWeightKg = cart.reduce(
    (sum, item) =>
      sum +
      estimateProductUnitWeightKg(item.product.category, item.product.title) *
        item.quantity,
    0
  );

  // Controlled by App shell so SplashScreen completes cleanly before prompting for location
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);

  const [deliveryQuote, setDeliveryQuote] = useState<DeliveryQuote>(() => {
    if (customerLocation?.confirmed) {
      const estKm = estimateRoadKmLocal(customerLocation.lat, customerLocation.lng);
      return computeLocalDeliveryQuote(
        estKm,
        DEFAULT_DELIVERY_STATE,
        Boolean(customerLocation.outsideKarachi),
        customerLocation.deliveryZone,
        {
          areaLabel: customerLocation.areaLabel,
          cartWeightKg,
        }
      );
    }
    return {
      deliverable: true,
      total_delivery_fee_pkr: DEFAULT_DELIVERY_STATE.base_fare_pkr,
    };
  });
  const [isCalculatingDelivery, setIsCalculatingDelivery] = useState(false);
  const lastCalculatedKeyRef = useRef<string | null>(null);
  const hasMountedProductsRef = useRef(false);
  const hasMountedOrdersRef = useRef(false);
  const hasMountedCartRef = useRef(false);
  const hasMountedWishlistRef = useRef(false);
  const adminTokenRef = useRef<string | null>(null);
  const serverCatalogOverridesRef = useRef<Record<string, CatalogOverrideRecord>>({});
  const firestoreCatalogOverridesRef = useRef<Record<string, CatalogOverrideRecord>>({});

  const setStoreAdminToken = useCallback((token: string | null) => {
    adminTokenRef.current = token;
  }, []);

  const isVerifiedFirestoreAdmin = useCallback(() => {
    const current = auth.currentUser;
    return Boolean(
      current?.emailVerified &&
        current?.email?.toLowerCase() === 'ozaaspk.com@gmail.com'
    );
  }, []);

  const writeCatalogOverrideToFirestore = useCallback(
    async (
      productId: string,
      payload: {
        deleted?: boolean;
        isCustom?: boolean;
        title?: string;
        category?: ProductCategory;
        pricePkr: number;
        comparePricePkr?: number | null;
        stockStatus: StockStatus;
        capacityOrSpec?: string;
        description?: string;
        image?: string;
        createdAt?: string;
      }
    ) => {
      if (!isVerifiedFirestoreAdmin()) return;
      const safeId = productId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (!safeId) return;

      const docPayload: Record<string, unknown> = {
        id: safeId,
        visibility: 'storefront',
        pricePkr: Math.max(1, Math.round(payload.pricePkr)),
        stockStatus: payload.stockStatus,
        updatedAt: serverTimestamp(),
      };
      if (typeof payload.deleted === 'boolean') {
        docPayload.deleted = payload.deleted;
      }
      if (typeof payload.isCustom === 'boolean') {
        docPayload.isCustom = payload.isCustom;
      }
      if (payload.title) {
        docPayload.title = payload.title.slice(0, 200);
      }
      if (payload.category) {
        docPayload.category = payload.category;
      }
      if (payload.comparePricePkr === null) {
        docPayload.comparePricePkr = null;
      } else if (
        typeof payload.comparePricePkr === 'number' &&
        payload.comparePricePkr > 0
      ) {
        docPayload.comparePricePkr = Math.round(payload.comparePricePkr);
      }
      if (payload.capacityOrSpec !== undefined) {
        docPayload.capacityOrSpec = payload.capacityOrSpec.slice(0, 160);
      }
      if (payload.description) {
        docPayload.description = payload.description.slice(0, 1000);
      }
      if (payload.image && payload.image.length <= 500) {
        docPayload.image = payload.image;
      }
      if (payload.createdAt) {
        docPayload.createdAt = payload.createdAt.slice(0, 48);
      }

      try {
        await setDoc(doc(db, 'catalog', safeId), docPayload, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `catalog/${safeId}`);
      }
    },
    [isVerifiedFirestoreAdmin]
  );

  // Sync live storefront catalog overrides from Express server + Firebase Firestore
  useEffect(() => {
    let active = true;
    const applyCombinedCatalog = () => {
      if (!active) return;
      setProducts((prev) =>
        mergeProductsWithOverrides(
          serverCatalogOverridesRef.current,
          firestoreCatalogOverridesRef.current,
          prev
        )
      );
    };

    const loadServerCatalog = async () => {
      try {
        const resp = await fetch('/api/catalog', { cache: 'no-store' });
        if (!resp.ok || !active) return;
        const data = (await resp.json()) as {
          overrides?: Record<string, CatalogOverrideRecord>;
        };
        if (data.overrides && typeof data.overrides === 'object') {
          serverCatalogOverridesRef.current = data.overrides;
          applyCombinedCatalog();
        }
      } catch {
        // Keep bundled + local catalog if offline
      }
    };
    void loadServerCatalog();

    const catalogQuery = query(
      collection(db, 'catalog'),
      where('visibility', '==', 'storefront'),
      limit(250)
    );
    const unsubscribeCatalog = onSnapshot(
      catalogQuery,
      (snapshot) => {
        const nextMap: Record<string, CatalogOverrideRecord> = {};
        for (const docSnap of snapshot.docs) {
          const data = docSnap.data() as Record<string, unknown>;
          const updatedAtVal = data.updatedAt as
            | { toDate?: () => Date }
            | string
            | undefined;
          const updatedIso =
            updatedAtVal &&
            typeof updatedAtVal === 'object' &&
            typeof updatedAtVal.toDate === 'function'
              ? updatedAtVal.toDate().toISOString()
              : typeof updatedAtVal === 'string'
              ? updatedAtVal
              : undefined;

          nextMap[docSnap.id] = {
            id: String(data.id || docSnap.id),
            deleted: typeof data.deleted === 'boolean' ? data.deleted : undefined,
            isCustom: typeof data.isCustom === 'boolean' ? data.isCustom : undefined,
            title: typeof data.title === 'string' ? data.title : undefined,
            category:
              typeof data.category === 'string'
                ? (data.category as ProductCategory)
                : undefined,
            pricePkr:
              typeof data.pricePkr === 'number' ? data.pricePkr : undefined,
            comparePricePkr:
              data.comparePricePkr === null
                ? null
                : typeof data.comparePricePkr === 'number'
                ? data.comparePricePkr
                : undefined,
            stockStatus:
              data.stockStatus === 'In Stock' ||
              data.stockStatus === 'Out of Stock'
                ? data.stockStatus
                : undefined,
            capacityOrSpec:
              typeof data.capacityOrSpec === 'string'
                ? data.capacityOrSpec
                : undefined,
            description:
              typeof data.description === 'string'
                ? data.description
                : undefined,
            image: typeof data.image === 'string' ? data.image : undefined,
            createdAt:
              typeof data.createdAt === 'string' ? data.createdAt : undefined,
            updatedAt: updatedIso,
          };
        }
        firestoreCatalogOverridesRef.current = nextMap;
        applyCombinedCatalog();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'catalog');
        } catch {
          // Non-fatal fallback to bundled + server catalog
        }
      }
    );

    return () => {
      active = false;
      unsubscribeCatalog();
    };
  }, []);

  const refreshDeliveryConfig = useCallback(async () => {
    try {
      const resp = await fetch('/api/delivery/config');
      if (resp.ok) {
        const data = (await resp.json()) as DeliveryConfigState;
        setDeliveryConfig(data);
      }
    } catch {
      // Keep default state if offline
    }
  }, []);

  useEffect(() => {
    refreshDeliveryConfig();
  }, [refreshDeliveryConfig]);

  useEffect(() => {
    let active = true;
    const loadReviews = async () => {
      setReviewsLoading(true);
      try {
        const resp = await fetch('/api/reviews');
        if (!resp.ok) return;
        const data = (await resp.json()) as { reviews?: CustomerReview[] };
        if (active && Array.isArray(data.reviews) && data.reviews.length > 0) {
          const hydrated = data.reviews.map(hydrateReviewMedia);
          setReviews(hydrated);
          try {
            window.localStorage.setItem(
              REVIEWS_STORAGE_KEY,
              JSON.stringify(hydrated.slice(0, 60))
            );
          } catch {
            // Ignore storage quota error
          }
        }
      } catch {
        // Keep seeded/cached reviews if offline
      } finally {
        if (active) setReviewsLoading(false);
      }
    };
    void loadReviews();
    return () => {
      active = false;
    };
  }, []);

  // Delivery calculation: instant deterministic quote for all zones + background Karachi road refinement for GPS/map-pin
  const locationConfirmed = Boolean(customerLocation?.confirmed);
  const locationAreaLabel = customerLocation?.areaLabel || '';
  const locationLat = customerLocation?.lat ?? KARACHI_NEIGHBORHOODS[0].lat;
  const locationLng = customerLocation?.lng ?? KARACHI_NEIGHBORHOODS[0].lng;
  const locationOutside = Boolean(customerLocation?.outsideKarachi);
  const locationZone = customerLocation?.deliveryZone || 'local';
  const locationSource = customerLocation?.source || 'dropdown';
  const cfgPetrol = deliveryConfig.current_petrol_price_pkr;
  const cfgFuelAvg = deliveryConfig.bike_fuel_average_km_per_liter;
  const cfgRiderMargin = deliveryConfig.maintenance_and_rider_margin_per_km;
  const cfgBaseFare = deliveryConfig.base_fare_pkr;
  const cfgFreeKm = deliveryConfig.free_base_distance_km;
  const cfgMaxKarachiKm = deliveryConfig.max_karachi_distance_km;
  const cfgNationwide = deliveryConfig.nationwide_courier_fee_pkr;
  const cfgInternational = deliveryConfig.international_shipping_fee_pkr;
  const configUpdatedAt = deliveryConfig.updatedAt ?? 'init';

  useEffect(() => {
    if (!locationConfirmed) return;

    const currentConfig: DeliveryConfigState = {
      current_petrol_price_pkr: cfgPetrol,
      bike_fuel_average_km_per_liter: cfgFuelAvg,
      maintenance_and_rider_margin_per_km: cfgRiderMargin,
      base_fare_pkr: cfgBaseFare,
      free_base_distance_km: cfgFreeKm,
      max_karachi_distance_km: cfgMaxKarachiKm,
      nationwide_courier_fee_pkr: cfgNationwide,
      international_shipping_fee_pkr: cfgInternational,
      fuel_cost_per_km: cfgPetrol / cfgFuelAvg,
      total_per_km_rate: cfgPetrol / cfgFuelAvg + cfgRiderMargin,
      updatedAt: configUpdatedAt,
    };

    const estKm = estimateRoadKmLocal(locationLat, locationLng);
    const instantQuote = computeLocalDeliveryQuote(
      estKm,
      currentConfig,
      locationOutside,
      locationZone,
      {
        areaLabel: locationAreaLabel,
        cartWeightKg,
      }
    );

    setDeliveryQuote(instantQuote);

    // Nationwide Pakistan & Worldwide cities + fixed dropdown areas are 100% deterministic: never block on "Calculating..."
    const needsDrivingRouteRefinement =
      locationZone === 'local' && locationSource !== 'dropdown';

    if (!needsDrivingRouteRefinement) {
      setIsCalculatingDelivery(false);
      return;
    }

    const requestKey = `${locationLat.toFixed(5)},${locationLng.toFixed(5)}:${locationZone}:${locationOutside}:${cartWeightKg.toFixed(1)}:${configUpdatedAt}`;
    if (lastCalculatedKeyRef.current === requestKey) {
      setIsCalculatingDelivery(false);
      return;
    }

    const controller = new AbortController();
    const abortTimeout = window.setTimeout(() => controller.abort(), 2500);
    const timer = window.setTimeout(async () => {
      try {
        const resp = await fetch('/api/delivery/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerLat: locationLat,
            customerLng: locationLng,
            deliveryZone: locationZone,
            outsideKarachi: locationOutside,
            areaLabel: locationAreaLabel,
            cartWeightKg,
          }),
          signal: controller.signal,
        });
        if (!resp.ok) return;
        const data = (await resp.json()) as DeliveryQuote;
        if (data.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (typeof data.deliverable === 'boolean') {
          lastCalculatedKeyRef.current = requestKey;
          setDeliveryQuote({
            deliverable: data.deliverable,
            delivery_zone: data.delivery_zone,
            delivery_tier_label: data.delivery_tier_label,
            estimated_days: data.estimated_days,
            parcel_weight_kg: data.parcel_weight_kg,
            distance_km: data.distance_km,
            message: data.message,
            total_delivery_fee_pkr: data.total_delivery_fee_pkr ?? instantQuote.total_delivery_fee_pkr,
          });
        }
      } catch {
        // Keep instant offline calculation without blocking checkout
      } finally {
        window.clearTimeout(abortTimeout);
        setIsCalculatingDelivery(false);
      }
    }, 60);

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(abortTimeout);
      controller.abort();
      setIsCalculatingDelivery(false);
    };
  }, [
    locationConfirmed,
    locationAreaLabel,
    locationLat,
    locationLng,
    locationZone,
    locationOutside,
    locationSource,
    cartWeightKg,
    cfgPetrol,
    cfgFuelAvg,
    cfgRiderMargin,
    cfgBaseFare,
    cfgFreeKm,
    cfgMaxKarachiKm,
    cfgNationwide,
    cfgInternational,
    configUpdatedAt,
  ]);

  const openLocationModal = useCallback(() => {
    setIsLocationModalOpen(true);
  }, []);

  const closeLocationModal = useCallback(() => {
    setIsLocationModalOpen(false);
  }, []);

  const confirmCustomerLocation = useCallback(
    (loc: Omit<CustomerLocationState, 'confirmed'>) => {
      const confirmed: CustomerLocationState = {
        ...loc,
        areaLabel: cleanLocationDisplayLabel(loc.areaLabel),
        formattedAddress: cleanLocationDisplayLabel(loc.formattedAddress),
        confirmed: true,
      };
      lastCalculatedKeyRef.current = null;
      const estKm = estimateRoadKmLocal(confirmed.lat, confirmed.lng);
      const immediateQuote = computeLocalDeliveryQuote(
        estKm,
        deliveryConfig,
        Boolean(confirmed.outsideKarachi),
        confirmed.deliveryZone,
        {
          areaLabel: confirmed.areaLabel,
          cartWeightKg,
        }
      );
      setIsCalculatingDelivery(false);
      setDeliveryQuote(immediateQuote);
      setCustomerLocation(confirmed);
      try {
        window.localStorage.setItem(
          LOCATION_STORAGE_KEY,
          JSON.stringify(confirmed)
        );
      } catch {
        // Ignore storage errors
      }
      setIsLocationModalOpen(false);
    },
    [deliveryConfig, cartWeightKg]
  );

  const updateDeliveryConfigOnServer = async (
    token: string,
    updates: Partial<DeliveryConfigState>
  ): Promise<DeliveryConfigState> => {
    const resp = await fetch('/api/delivery/config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(updates),
    });

    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || 'Failed to update delivery config');
    }

    lastCalculatedKeyRef.current = null;
    setDeliveryConfig(data as DeliveryConfigState);
    return data as DeliveryConfigState;
  };

  useEffect(() => {
    if (!hasMountedProductsRef.current) {
      hasMountedProductsRef.current = true;
      return;
    }
    try {
      window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    if (!hasMountedOrdersRef.current) {
      hasMountedOrdersRef.current = true;
      return;
    }
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    if (!hasMountedCartRef.current) {
      hasMountedCartRef.current = true;
      return;
    }
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    if (!hasMountedWishlistRef.current) {
      hasMountedWishlistRef.current = true;
      return;
    }
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage errors
    }
  }, [wishlist]);

  const openWishlistDrawer = useCallback(() => {
    setIsWishlistOpen(true);
  }, []);

  const closeWishlistDrawer = useCallback(() => {
    setIsWishlistOpen(false);
  }, []);

  const isInWishlist = useCallback(
    (productId: string) =>
      wishlist.some((entry) => entry.productId === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (product: Product, selection?: ProductSelection): boolean => {
      let added = false;
      setWishlist((prev) => {
        const exists = prev.some((item) => item.productId === product.id);
        if (exists) {
          added = false;
          return prev.filter((item) => item.productId !== product.id);
        }
        added = true;
        const defaultColor = product.colors?.[0];
        const defaultSize = product.sizes?.[0];
        const entry: WishlistItem = {
          productId: product.id,
          selectedColor: selection?.selectedColor ?? defaultColor?.name,
          selectedModelCode: selection?.selectedModelCode ?? defaultColor?.modelCode,
          selectedSize: selection?.selectedSize ?? defaultSize?.label,
          unitPricePkr:
            selection?.unitPricePkr ?? defaultSize?.pricePkr ?? product.pricePkr,
          selectedImage:
            selection?.selectedImage ??
            resolveVariantImage(product, defaultColor, defaultSize),
          addedAt: new Date().toISOString(),
        };
        return [entry, ...prev];
      });
      return added;
    },
    []
  );

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlist((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlist([]);
  }, []);

  const addProduct = (input: Omit<Product, 'id' | 'createdAt'>): Product => {
    const created: Product = applyCharmPricingToProduct({
      ...input,
      id: `item-${Date.now()}`,
      createdAt: new Date().toISOString(),
    });
    setProducts((prev) => sortByDepartmentPriority([created, ...prev]));

    const overridePayload: CatalogOverrideRecord = {
      id: created.id,
      isCustom: true,
      title: created.title,
      category: created.category,
      pricePkr: created.pricePkr,
      comparePricePkr: created.comparePricePkr ?? null,
      stockStatus: created.stockStatus,
      capacityOrSpec: created.capacityOrSpec || '',
      description: created.description,
      image: created.image,
      createdAt: created.createdAt,
    };

    if (adminTokenRef.current) {
      void fetch(`/api/admin/catalog/${encodeURIComponent(created.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminTokenRef.current}`,
        },
        body: JSON.stringify(overridePayload),
      }).catch(() => undefined);
    }

    void writeCatalogOverrideToFirestore(created.id, {
      isCustom: true,
      title: created.title,
      category: created.category,
      pricePkr: created.pricePkr,
      comparePricePkr: created.comparePricePkr ?? null,
      stockStatus: created.stockStatus,
      capacityOrSpec: created.capacityOrSpec || '',
      description: created.description,
      image: created.image,
      createdAt: created.createdAt,
    }).catch(() => undefined);

    return created;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    const normalizedUpdates: Partial<Product> = { ...updates };
    if (typeof updates.pricePkr === 'number') {
      normalizedUpdates.pricePkr = toCharmPrice99(updates.pricePkr);
    }
    if (typeof updates.comparePricePkr === 'number') {
      normalizedUpdates.comparePricePkr = toCharmPrice99(updates.comparePricePkr);
    }

    let nextProductSnapshot: Product | undefined;
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = applyCharmPricingToProduct({
          ...item,
          ...normalizedUpdates,
        });
        nextProductSnapshot = updated;
        return updated;
      })
    );
    setCart((prev) =>
      prev.map((entry) =>
        entry.product.id === id
          ? {
              ...entry,
              product: applyCharmPricingToProduct({
                ...entry.product,
                ...normalizedUpdates,
              }),
            }
          : entry
      )
    );

    const effective =
      nextProductSnapshot ||
      products.find((p) => p.id === id) || {
        ...normalizedUpdates,
        id,
      };
    const effectivePrice = Number(
      normalizedUpdates.pricePkr ?? effective.pricePkr ?? 1999
    );
    const effectiveStock: StockStatus =
      normalizedUpdates.stockStatus ?? effective.stockStatus ?? 'In Stock';

    const serverBody: Record<string, unknown> = {
      isCustom: id.startsWith('item-'),
      pricePkr: effectivePrice,
      stockStatus: effectiveStock,
      ...(normalizedUpdates.title !== undefined
        ? { title: normalizedUpdates.title }
        : {}),
      ...(normalizedUpdates.category !== undefined
        ? { category: normalizedUpdates.category }
        : {}),
      ...(updates.comparePricePkr === undefined && 'comparePricePkr' in updates
        ? { comparePricePkr: null }
        : normalizedUpdates.comparePricePkr !== undefined
        ? { comparePricePkr: normalizedUpdates.comparePricePkr }
        : {}),
      ...(normalizedUpdates.capacityOrSpec !== undefined
        ? { capacityOrSpec: normalizedUpdates.capacityOrSpec || '' }
        : {}),
      ...(normalizedUpdates.description !== undefined
        ? { description: normalizedUpdates.description }
        : {}),
      ...(normalizedUpdates.image !== undefined
        ? { image: normalizedUpdates.image }
        : {}),
    };

    if (adminTokenRef.current) {
      void fetch(`/api/admin/catalog/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminTokenRef.current}`,
        },
        body: JSON.stringify(serverBody),
      }).catch(() => undefined);
    }

    void writeCatalogOverrideToFirestore(id, {
      isCustom: id.startsWith('item-'),
      title: normalizedUpdates.title ?? effective.title,
      category: normalizedUpdates.category ?? effective.category,
      pricePkr: effectivePrice,
      comparePricePkr:
        updates.comparePricePkr === undefined && 'comparePricePkr' in updates
          ? null
          : normalizedUpdates.comparePricePkr ?? effective.comparePricePkr ?? null,
      stockStatus: effectiveStock,
      capacityOrSpec:
        normalizedUpdates.capacityOrSpec ?? effective.capacityOrSpec,
      description: normalizedUpdates.description ?? effective.description,
      image: normalizedUpdates.image ?? effective.image,
    }).catch(() => undefined);
  };

  const deleteProduct = (id: string) => {
    const existing = products.find((item) => item.id === id);
    setProducts((prev) => prev.filter((item) => item.id !== id));
    setCart((prev) => prev.filter((entry) => entry.product.id !== id));

    if (adminTokenRef.current) {
      void fetch(`/api/admin/catalog/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${adminTokenRef.current}`,
        },
      }).catch(() => undefined);
    }

    if (isVerifiedFirestoreAdmin()) {
      const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
      if (safeId) {
        if (safeId.startsWith('item-')) {
          void deleteDoc(doc(db, 'catalog', safeId)).catch((err) => {
            try {
              handleFirestoreError(err, OperationType.DELETE, `catalog/${safeId}`);
            } catch {
              // Ignore non-fatal sync error
            }
          });
        } else {
          void writeCatalogOverrideToFirestore(safeId, {
            deleted: true,
            pricePkr: existing?.pricePkr ?? 1999,
            stockStatus: existing?.stockStatus ?? 'Out of Stock',
          }).catch(() => undefined);
        }
      }
    }
  };

  const addToCart = useCallback(
    (product: Product, quantity = 1, selection?: ProductSelection) => {
      if (product.stockStatus === 'Out of Stock') return;
      const defaultColor = product.colors?.[0];
      const defaultSize = product.sizes?.[0];
      const resolvedSelection: ProductSelection = {
        selectedColor: selection?.selectedColor ?? defaultColor?.name,
        selectedModelCode: selection?.selectedModelCode ?? defaultColor?.modelCode,
        selectedSize: selection?.selectedSize ?? defaultSize?.label,
        unitPricePkr:
          selection?.unitPricePkr ?? defaultSize?.pricePkr ?? product.pricePkr,
        selectedImage:
          selection?.selectedImage ??
          resolveVariantImage(product, defaultColor, defaultSize),
      };
      const variantKey = buildCartVariantKey(product.id, resolvedSelection);

      setCart((prev) => {
        const existing = prev.find(
          (item) => (item.variantKey || item.product.id) === variantKey
        );
        if (existing) {
          return prev.map((item) =>
            (item.variantKey || item.product.id) === variantKey
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }
        return [
          ...prev,
          {
            variantKey,
            product,
            quantity,
            ...resolvedSelection,
          },
        ];
      });
    },
    []
  );

  const updateCartQuantity = (variantKeyOrProductId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(variantKeyOrProductId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        (item.variantKey || item.product.id) === variantKeyOrProductId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeFromCart = (variantKeyOrProductId: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => (item.variantKey || item.product.id) !== variantKeyOrProductId
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const isInCart = useCallback(
    (productId: string, variantKey?: string) =>
      cart.some((entry) =>
        variantKey
          ? (entry.variantKey || entry.product.id) === variantKey
          : entry.product.id === productId
      ),
    [cart]
  );

  const getCartQuantity = useCallback(
    (productId: string, variantKey?: string) =>
      cart
        .filter((entry) =>
          variantKey
            ? (entry.variantKey || entry.product.id) === variantKey
            : entry.product.id === productId
        )
        .reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) =>
      sum + (item.unitPricePkr ?? item.product.pricePkr) * item.quantity,
    0
  );
  const bundleSummary = computeCartBundleDiscount(cart);
  const wishlistCount = wishlist.length;

  const placeCODOrder = (details: {
    customerName: string;
    mobileNumber: string;
    karachiArea: string;
    deliveryFeePkr: number;
    streetAddress: string;
    notes?: string;
  }): CODOrder => {
    const orderNumber = `OZ-${Math.floor(2042 + Math.random() * 7950)}`;
    const bundleNote =
      bundleSummary.isUnlocked && bundleSummary.discountAmountPkr > 0
        ? `[Bundle ${bundleSummary.discountPercent}% OFF: -Rs. ${bundleSummary.discountAmountPkr.toLocaleString('en-PK')}]`
        : '';
    const mergedNotes = [details.notes?.trim(), bundleNote]
      .filter(Boolean)
      .join(' · ')
      .slice(0, 290);
    const effectiveSubtotal = bundleSummary.discountedSubtotalPkr;

    const newOrder: CODOrder = {
      id: orderNumber,
      customerName: details.customerName.trim(),
      mobileNumber: details.mobileNumber.trim(),
      karachiArea: details.karachiArea,
      streetAddress: details.streetAddress.trim(),
      ...(mergedNotes ? { notes: mergedNotes } : {}),
      items: cart.map((entry) => {
        const variantParts = [
          entry.selectedModelCode && entry.selectedColor
            ? `${entry.selectedModelCode} ${entry.selectedColor}`
            : entry.selectedColor,
          entry.selectedSize,
        ].filter(Boolean);
        const variantSuffix =
          variantParts.length > 0 ? ` (${variantParts.join(' · ')})` : '';
        const fullTitle = `${entry.product.title}${variantSuffix}`.slice(0, 195);
        return {
          productId: entry.product.id,
          title: fullTitle,
          pricePkr: entry.unitPricePkr ?? entry.product.pricePkr,
          quantity: entry.quantity,
          image: entry.selectedImage ?? entry.product.image,
        };
      }),
      subtotalPkr: effectiveSubtotal,
      deliveryFeePkr: details.deliveryFeePkr,
      totalPkr: effectiveSubtotal + details.deliveryFeePkr,
      status: 'Pending',
      source: auth.currentUser ? 'google' : 'guest',
      ...(auth.currentUser?.uid ? { userId: auth.currentUser.uid } : {}),
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);

    // Sync guest and customer orders to backend for Admin & Track Order page
    void fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrder),
    }).catch(() => undefined);

    return newOrder;
  };

  const mergeExternalOrders = useCallback((incomingOrders: CODOrder[]) => {
    if (!Array.isArray(incomingOrders) || incomingOrders.length === 0) return;
    setOrders((prev) => {
      const byId = new Map<string, CODOrder>();
      for (const order of prev) {
        byId.set(order.id, order);
      }
      for (const inc of incomingOrders) {
        const existing = byId.get(inc.id);
        if (!existing) {
          byId.set(inc.id, inc);
          continue;
        }
        const incTime = new Date(inc.updatedAt || inc.createdAt).getTime();
        const exTime = new Date(
          existing.updatedAt || existing.createdAt
        ).getTime();
        if (incTime >= exTime) {
          byId.set(inc.id, { ...existing, ...inc });
        }
      }
      return Array.from(byId.values()).sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });
  }, []);

  const refreshAdminSyncedOrders = useCallback(
    async (token: string) => {
      try {
        const resp = await fetch('/api/admin/orders', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!resp.ok) return;
        const data = (await resp.json()) as { orders?: CODOrder[] };
        if (Array.isArray(data.orders)) {
          mergeExternalOrders(data.orders);
        }
      } catch {
        // Ignore offline error
      }
    },
    [mergeExternalOrders]
  );

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    const matchedOrder = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? { ...order, status, updatedAt: new Date().toISOString() }
          : order
      )
    );

    if (adminTokenRef.current) {
      void fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminTokenRef.current}`,
        },
        body: JSON.stringify({ status, order: matchedOrder }),
      }).catch(() => undefined);
    }

    if (isVerifiedFirestoreAdmin()) {
      const safeOrderId = orderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      if (safeOrderId) {
        void updateDoc(doc(db, 'orders', safeOrderId), {
          status,
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }
    }
  };

  const resetCatalogToDefaults = () => {
    serverCatalogOverridesRef.current = {};
    firestoreCatalogOverridesRef.current = {};
    setProducts(INITIAL_PRODUCTS);

    if (adminTokenRef.current) {
      void fetch('/api/admin/catalog/reset', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminTokenRef.current}`,
        },
      }).catch(() => undefined);
    }

    if (isVerifiedFirestoreAdmin()) {
      void (async () => {
        try {
          const snap = await getDocs(
            query(collection(db, 'catalog'), limit(250))
          );
          await Promise.all(
            snap.docs.map((docSnap) =>
              deleteDoc(doc(db, 'catalog', docSnap.id))
            )
          );
        } catch {
          // Non-fatal cleanup
        }
      })();
    }
  };

  const submitProductReview = useCallback(
    async (input: {
      productId: string;
      productTitle: string;
      reviewerName: string;
      location: string;
      rating: number;
      comment: string;
      photos: string[];
      orderId?: string;
    }): Promise<CustomerReview> => {
      const resp = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        review?: CustomerReview;
        error?: string;
      };
      if (!resp.ok || !data.review) {
        throw new Error(data.error || 'Could not submit your review right now.');
      }
      const created = hydrateReviewMedia(data.review);
      setReviews((prev) => {
        const next = [created, ...prev.filter((r) => r.id !== created.id)];
        try {
          window.localStorage.setItem(
            REVIEWS_STORAGE_KEY,
            JSON.stringify(next.slice(0, 60))
          );
        } catch {
          // Ignore storage quota error
        }
        return next;
      });
      return created;
    },
    []
  );

  const getProductReviewStats = useCallback(
    (productId: string) => {
      const productReviews = reviews.filter((r) => r.productId === productId);
      const count = productReviews.length;
      const avgRating =
        count > 0
          ? Number(
              (
                productReviews.reduce((sum, r) => sum + r.rating, 0) / count
              ).toFixed(1)
            )
          : 0;
      return { avgRating, count, productReviews };
    },
    [reviews]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        orders,
        cart,
        cartCount,
        cartSubtotal,
        bundleSummary,
        wishlist,
        wishlistCount,
        isWishlistOpen,
        openWishlistDrawer,
        closeWishlistDrawer,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        deliveryConfig,
        customerLocation,
        deliveryQuote,
        isCalculatingDelivery,
        isLocationModalOpen,
        openLocationModal,
        closeLocationModal,
        confirmCustomerLocation,
        refreshDeliveryConfig,
        updateDeliveryConfigOnServer,
        addProduct,
        updateProduct,
        deleteProduct,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        isInCart,
        getCartQuantity,
        placeCODOrder,
        updateOrderStatus,
        resetCatalogToDefaults,
        setStoreAdminToken,
        refreshAdminSyncedOrders,
        mergeExternalOrders,
        reviews,
        reviewsLoading,
        submitProductReview,
        getProductReviewStats,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside a StoreProvider');
  }
  return ctx;
}
