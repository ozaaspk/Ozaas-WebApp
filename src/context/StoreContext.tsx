import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { INITIAL_ORDERS, INITIAL_PRODUCTS } from '../data/initialCatalog';
import {
  KARACHI_HUB_COORDINATES,
  KARACHI_NEIGHBORHOODS,
} from '../data/karachiAreas';
import {
  CartItem,
  CODOrder,
  CustomerLocationState,
  DeliveryConfigState,
  DeliveryQuote,
  OrderStatus,
  Product,
} from '../types/store';

const PRODUCTS_STORAGE_KEY = 'ozaas_store_products_v3';
const ORDERS_STORAGE_KEY = 'ozaas_store_orders_v3';
const CART_STORAGE_KEY = 'ozaas_store_cart_v1';
const LOCATION_STORAGE_KEY = 'ozaas_customer_location_v1';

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
  deliveryZone?: 'local' | 'nationwide' | 'international'
): DeliveryQuote {
  const normalizedDistance = Number(Math.max(0, distanceKm).toFixed(1));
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

  if (zone === 'international') {
    const fee = Math.round((config.international_shipping_fee_pkr ?? 4500) / 10) * 10;
    return {
      deliverable: true,
      delivery_zone: 'international',
      delivery_tier_label: 'Worldwide Express Parcel',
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
    const fee = Math.round((config.nationwide_courier_fee_pkr ?? 350) / 10) * 10;
    return {
      deliverable: true,
      delivery_zone: 'nationwide',
      delivery_tier_label: 'All-Pakistan Express Courier (COD)',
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

  return {
    deliverable: true,
    delivery_zone: 'local',
    delivery_tier_label: 'Same / Next-Day Express Rider (COD)',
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
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  isInCart: (productId: string) => boolean;
  getCartQuantity: (productId: string) => number;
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

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [products, setProducts] = useState<Product[]>(() =>
    safeReadStorage<Product[]>(PRODUCTS_STORAGE_KEY, INITIAL_PRODUCTS)
  );
  const [orders, setOrders] = useState<CODOrder[]>(() =>
    safeReadStorage<CODOrder[]>(ORDERS_STORAGE_KEY, INITIAL_ORDERS)
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadStorage<CartItem[]>(CART_STORAGE_KEY, [])
  );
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
        return saved;
      }
      return null;
    });

  // Controlled by App shell so SplashScreen completes cleanly before prompting for location
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);

  const [deliveryQuote, setDeliveryQuote] = useState<DeliveryQuote>(() => ({
    deliverable: true,
    total_delivery_fee_pkr: DEFAULT_DELIVERY_STATE.base_fare_pkr,
  }));
  const [isCalculatingDelivery, setIsCalculatingDelivery] = useState(false);
  const lastCalculatedKeyRef = useRef<string | null>(null);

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

  // Backend-only delivery calculation triggered once customer confirms a location or config updates
  const locationConfirmed = Boolean(customerLocation?.confirmed);
  const locationLat = customerLocation?.lat ?? KARACHI_NEIGHBORHOODS[0].lat;
  const locationLng = customerLocation?.lng ?? KARACHI_NEIGHBORHOODS[0].lng;
  const locationOutside = Boolean(customerLocation?.outsideKarachi);
  const locationZone = customerLocation?.deliveryZone;
  const configUpdatedAt = deliveryConfig.updatedAt ?? 'init';

  useEffect(() => {
    if (!locationConfirmed) return;

    const requestKey = `${locationLat.toFixed(5)},${locationLng.toFixed(5)}:${locationZone || 'auto'}:${locationOutside}:${configUpdatedAt}`;

    // Instant fallback estimate while backend computes exact route distance
    const estKm = estimateRoadKmLocal(locationLat, locationLng);
    const localFallback = computeLocalDeliveryQuote(
      estKm,
      deliveryConfig,
      locationOutside,
      locationZone
    );
    setDeliveryQuote({
      deliverable: localFallback.deliverable,
      delivery_zone: localFallback.delivery_zone,
      delivery_tier_label: localFallback.delivery_tier_label,
      message: localFallback.message,
      total_delivery_fee_pkr: localFallback.total_delivery_fee_pkr,
    });

    if (lastCalculatedKeyRef.current === requestKey) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsCalculatingDelivery(true);
      try {
        const resp = await fetch('/api/delivery/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerLat: locationLat,
            customerLng: locationLng,
            deliveryZone: locationZone,
            outsideKarachi: locationOutside,
          }),
          signal: controller.signal,
        });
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
            message: data.message,
            total_delivery_fee_pkr: data.total_delivery_fee_pkr ?? 0,
          });
        }
      } catch {
        // Keep offline fallback if aborted or offline
      } finally {
        setIsCalculatingDelivery(false);
      }
    }, 120);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    locationConfirmed,
    locationLat,
    locationLng,
    locationZone,
    locationOutside,
    configUpdatedAt,
    deliveryConfig,
  ]);

  const openLocationModal = useCallback(() => {
    setIsLocationModalOpen(true);
  }, []);

  const closeLocationModal = useCallback(() => {
    setIsLocationModalOpen(false);
  }, []);

  const confirmCustomerLocation = useCallback(
    (loc: Omit<CustomerLocationState, 'confirmed'>) => {
      const confirmed: CustomerLocationState = { ...loc, confirmed: true };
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
    []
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
    try {
      window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  const addProduct = (input: Omit<Product, 'id' | 'createdAt'>): Product => {
    const created: Product = {
      ...input,
      id: `item-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setProducts((prev) => [created, ...prev]);
    return created;
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    setCart((prev) =>
      prev.map((entry) =>
        entry.product.id === id
          ? { ...entry, product: { ...entry.product, ...updates } }
          : entry
      )
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((item) => item.id !== id));
    setCart((prev) => prev.filter((entry) => entry.product.id !== id));
  };

  const addToCart = useCallback((product: Product, quantity = 1) => {
    if (product.stockStatus === 'Out of Stock') return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  }, []);

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const isInCart = useCallback(
    (productId: string) => cart.some((entry) => entry.product.id === productId),
    [cart]
  );

  const getCartQuantity = useCallback(
    (productId: string) =>
      cart.find((entry) => entry.product.id === productId)?.quantity ?? 0,
    [cart]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.product.pricePkr * item.quantity,
    0
  );

  const placeCODOrder = (details: {
    customerName: string;
    mobileNumber: string;
    karachiArea: string;
    deliveryFeePkr: number;
    streetAddress: string;
    notes?: string;
  }): CODOrder => {
    const orderNumber = `OZ-${Math.floor(2042 + Math.random() * 7950)}`;
    const newOrder: CODOrder = {
      id: orderNumber,
      customerName: details.customerName.trim(),
      mobileNumber: details.mobileNumber.trim(),
      karachiArea: details.karachiArea,
      streetAddress: details.streetAddress.trim(),
      notes: details.notes?.trim(),
      items: cart.map((entry) => ({
        productId: entry.product.id,
        title: entry.product.title,
        pricePkr: entry.product.pricePkr,
        quantity: entry.quantity,
        image: entry.product.image,
      })),
      subtotalPkr: cartSubtotal,
      deliveryFeePkr: details.deliveryFeePkr,
      totalPkr: cartSubtotal + details.deliveryFeePkr,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    return newOrder;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );
  };

  const resetCatalogToDefaults = () => {
    setProducts(INITIAL_PRODUCTS);
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        orders,
        cart,
        cartCount,
        cartSubtotal,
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
