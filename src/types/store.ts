export type ProductCategory =
  | 'Vacuum Flasks'
  | 'Water Coolers'
  | 'Insulated Hotpots'
  | 'Giftsets';

export type ProductBrand = 'Thermex';

export type StorefrontFilter = 'All' | ProductCategory;

export type StockStatus = 'In Stock' | 'Out of Stock';

export type AppRoute =
  | 'store'
  | 'track'
  | 'admin'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'shipping'
  | 'data-deletion';

export type OrderStatus =
  | 'Pending'
  | 'Out for Delivery - Ozaas Rider'
  | 'Delivered';

export interface ProductColorOption {
  name: string;
  hex: string;
  modelCode?: string;
  image?: string;
  note?: string;
}

export interface ProductSizeOption {
  label: string;
  pricePkr: number;
  comparePricePkr?: number;
  specDetail?: string;
  image?: string;
  colorImages?: Record<string, string>;
}

export interface Product {
  id: string;
  title: string;
  brand?: ProductBrand;
  series?: string;
  category: ProductCategory;
  pricePkr: number;
  comparePricePkr?: number;
  stockStatus: StockStatus;
  description: string;
  image: string;
  capacityOrSpec?: string;
  colors?: ProductColorOption[];
  sizes?: ProductSizeOption[];
  featured?: boolean;
  createdAt: string;
}

export interface ProductSelection {
  selectedColor?: string;
  selectedModelCode?: string;
  selectedSize?: string;
  unitPricePkr?: number;
  selectedImage?: string;
}

export interface CartItem {
  variantKey?: string;
  product: Product;
  quantity: number;
  selectedColor?: string;
  selectedModelCode?: string;
  selectedSize?: string;
  unitPricePkr?: number;
  selectedImage?: string;
}

export interface WishlistItem {
  productId: string;
  selectedColor?: string;
  selectedModelCode?: string;
  selectedSize?: string;
  unitPricePkr?: number;
  selectedImage?: string;
  addedAt: string;
}

export interface CartBundleSummary {
  ruleType:
    | 'none'
    | 'multi-item-tier'
    | 'matching-kitchenware'
    | 'bridal-combo';
  isUnlocked: boolean;
  discountPercent: number;
  discountAmountPkr: number;
  rawSubtotalPkr: number;
  discountedSubtotalPkr: number;
  progressPercent: number;
  bannerTitle: string;
  bannerSubtitle: string;
  nextUnlockHint?: string;
  potentialSavingsPkr: number;
}

export interface OrderItem {
  productId: string;
  title: string;
  pricePkr: number;
  quantity: number;
  image: string;
}

export interface CODOrder {
  id: string;
  customerName: string;
  mobileNumber: string;
  karachiArea: string;
  distanceKm?: number;
  streetAddress: string;
  notes?: string;
  items: OrderItem[];
  subtotalPkr: number;
  deliveryFeePkr: number;
  totalPkr: number;
  status: OrderStatus;
  source?: 'guest' | 'google';
  userId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface KarachiAreaOption {
  label: string;
  distanceKm: number;
  outsideKarachi?: boolean;
}

export interface DeliveryConfigState {
  current_petrol_price_pkr: number;
  bike_fuel_average_km_per_liter: number;
  maintenance_and_rider_margin_per_km: number;
  base_fare_pkr: number;
  free_base_distance_km: number;
  max_karachi_distance_km: number;
  nationwide_courier_fee_pkr: number;
  international_shipping_fee_pkr: number;
  fuel_cost_per_km: number;
  total_per_km_rate: number;
  updatedAt?: string;
}

export interface CustomerLocationState {
  areaLabel: string;
  formattedAddress?: string;
  lat: number;
  lng: number;
  deliveryZone?: 'local' | 'nationwide' | 'international';
  outsideKarachi?: boolean;
  source: 'gps' | 'dropdown' | 'map-pin';
  confirmed: boolean;
}

export interface DeliveryQuote {
  deliverable: boolean;
  delivery_zone?: 'local' | 'nationwide' | 'international';
  delivery_tier_label?: string;
  estimated_days?: string;
  parcel_weight_kg?: number;
  message?: string;
  total_delivery_fee_pkr: number;
  quotaExceeded?: boolean;
  distance_km?: number;
  base_fare_pkr?: number;
  free_base_distance_km?: number;
  extra_km?: number;
  current_petrol_price_pkr?: number;
  fuel_cost_per_km?: number;
  total_per_km_rate?: number;
}

export interface CustomerReview {
  id: string;
  productId: string;
  productTitle: string;
  reviewerName: string;
  location: string;
  rating: number;
  comment: string;
  photos: string[];
  caption?: string;
  verifiedPurchase: boolean;
  orderId?: string;
  dateLabel: string;
  createdAt: string;
}

