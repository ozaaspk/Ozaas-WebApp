export type ProductCategory =
  | 'Vacuum Flasks'
  | 'Wooden Kitchenware'
  | 'Stainless Steel Cutlery'
  | 'Glassware & Tools';

export type StockStatus = 'In Stock' | 'Out of Stock';

export type AppRoute =
  | 'store'
  | 'admin'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'shipping';

export type OrderStatus =
  | 'Pending'
  | 'Out for Delivery - Ozaas Rider'
  | 'Delivered';

export interface Product {
  id: string;
  title: string;
  category: ProductCategory;
  pricePkr: number;
  comparePricePkr?: number;
  stockStatus: StockStatus;
  description: string;
  image: string;
  capacityOrSpec?: string;
  featured?: boolean;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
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
  createdAt: string;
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
