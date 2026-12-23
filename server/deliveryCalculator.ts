/**
 * OZAAS Nationwide Pakistan & Worldwide Delivery Pricing Engine
 * Dispatched from Sector 7D/1 North Karachi, Pakistan:
 * - Zone 1 (local): Karachi local rider delivery calculated dynamically from live petrol rate & km distance.
 * - Zone 2 (nationwide): Flat-rate COD courier across all cities in Pakistan.
 * - Zone 3 (international): Tracked international parcel delivery worldwide.
 */

import { resolveDestinationCourierProfile } from '../src/data/karachiAreas.ts';

export type DeliveryZone = 'local' | 'nationwide' | 'international';

export interface DeliveryConfig {
  current_petrol_price_pkr: number;
  bike_fuel_average_km_per_liter: number;
  maintenance_and_rider_margin_per_km: number;
  base_fare_pkr: number;
  free_base_distance_km: number;
  max_karachi_distance_km: number;
  nationwide_courier_fee_pkr: number;
  international_shipping_fee_pkr: number;
  updatedAt: string;
}

export interface DeliveryCalculationSuccess {
  deliverable: true;
  delivery_zone: DeliveryZone;
  delivery_tier_label: string;
  estimated_days: string;
  parcel_weight_kg: number;
  distance_km: number;
  base_fare_pkr: number;
  free_base_distance_km: number;
  extra_km: number;
  current_petrol_price_pkr: number;
  bike_fuel_average_km_per_liter: number;
  maintenance_and_rider_margin_per_km: number;
  fuel_cost_per_km: number;
  total_per_km_rate: number;
  raw_delivery_fee_pkr: number;
  total_delivery_fee_pkr: number;
  currency: 'PKR';
  store_origin: string;
}

export type DeliveryCalculationResult = DeliveryCalculationSuccess;

export const STORE_ORIGIN_NAME = 'Sector 7D/1 North Karachi, Pakistan';
export const STORE_COORDINATES = { lat: 24.9887, lng: 67.0652 };

export const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  current_petrol_price_pkr: 311,
  bike_fuel_average_km_per_liter: 40,
  maintenance_and_rider_margin_per_km: 12,
  base_fare_pkr: 100,
  free_base_distance_km: 3,
  max_karachi_distance_km: 35,
  nationwide_courier_fee_pkr: 350,
  international_shipping_fee_pkr: 4500,
  updatedAt: new Date().toISOString(),
};

export function computeDerivedRates(config: DeliveryConfig) {
  const fuel_cost_per_km =
    config.current_petrol_price_pkr / config.bike_fuel_average_km_per_liter;
  const total_per_km_rate =
    fuel_cost_per_km + config.maintenance_and_rider_margin_per_km;

  return {
    fuel_cost_per_km: Number(fuel_cost_per_km.toFixed(2)),
    total_per_km_rate: Number(total_per_km_rate.toFixed(2)),
    raw_fuel_cost_per_km: fuel_cost_per_km,
    raw_total_per_km_rate: total_per_km_rate,
  };
}

/**
 * Rounds any PKR fee to the nearest 10 PKR (e.g. 143 -> 140, 147 -> 150)
 * for clean Cash-on-Delivery (COD) handling.
 */
export function roundToNearestTenPkr(amount: number): number {
  return Math.round(amount / 10) * 10;
}

/**
 * Estimates road driving distance from North Karachi dispatch hub using
 * Haversine distance multiplied by an urban road factor when Routes API is unavailable.
 */
export function estimateKarachiRoadDistanceKm(
  customerLat: number,
  customerLng: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(customerLat - STORE_COORDINATES.lat);
  const dLng = toRad(customerLng - STORE_COORDINATES.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(STORE_COORDINATES.lat)) *
      Math.cos(toRad(customerLat)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = earthRadiusKm * c;
  return Number((straightKm * 1.32).toFixed(1));
}

export function calculateDeliveryFee(params: {
  distanceKm: number;
  config: DeliveryConfig;
  deliveryZone?: DeliveryZone;
  outsideKarachi?: boolean;
  areaLabel?: string;
  cartWeightKg?: number;
}): DeliveryCalculationResult {
  const {
    distanceKm,
    config,
    outsideKarachi = false,
    areaLabel,
    cartWeightKg = 0,
  } = params;
  const normalizedDistance = Number(Math.max(0, distanceKm).toFixed(1));
  const effectiveWeightKg =
    Number.isFinite(cartWeightKg) && cartWeightKg > 0
      ? Number(cartWeightKg.toFixed(1))
      : 1;
  const {
    fuel_cost_per_km,
    total_per_km_rate,
    raw_total_per_km_rate,
  } = computeDerivedRates(config);

  let zone: DeliveryZone = params.deliveryZone || 'local';
  if (!params.deliveryZone) {
    if (normalizedDistance > 1800) {
      zone = 'international';
    } else if (outsideKarachi || normalizedDistance > config.max_karachi_distance_km) {
      zone = 'nationwide';
    } else {
      zone = 'local';
    }
  }

  const profile = resolveDestinationCourierProfile(zone, areaLabel);

  if (zone === 'international') {
    const adminBase = Number(config.international_shipping_fee_pkr ?? 4500);
    const scaleFactor = adminBase / 4500;
    const extraKg = Math.max(0, Math.ceil(effectiveWeightKg - 2));
    const weightAddPkr = Math.min(3600, extraKg * 600);
    const scaledBase = Math.round(profile.baseRatePkr * scaleFactor);
    const fee =
      adminBase <= 0 ? 0 : roundToNearestTenPkr(scaledBase + weightAddPkr);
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
      bike_fuel_average_km_per_liter: config.bike_fuel_average_km_per_liter,
      maintenance_and_rider_margin_per_km:
        config.maintenance_and_rider_margin_per_km,
      fuel_cost_per_km,
      total_per_km_rate,
      raw_delivery_fee_pkr: fee,
      total_delivery_fee_pkr: fee,
      currency: 'PKR',
      store_origin: STORE_ORIGIN_NAME,
    };
  }

  if (zone === 'nationwide') {
    const adminBase = Number(config.nationwide_courier_fee_pkr ?? 350);
    const scaleFactor = adminBase / 350;
    // Standard Pakistan courier base covers up to 2.0kg; each additional kg adds Rs. 50 (capped at Rs. 350)
    const extraKg = Math.max(0, Math.ceil(effectiveWeightKg - 2));
    const weightAddPkr = Math.min(350, extraKg * 50);
    const scaledBase = Math.round(profile.baseRatePkr * scaleFactor);
    const fee =
      adminBase <= 0 ? 0 : roundToNearestTenPkr(scaledBase + weightAddPkr);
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
      bike_fuel_average_km_per_liter: config.bike_fuel_average_km_per_liter,
      maintenance_and_rider_margin_per_km:
        config.maintenance_and_rider_margin_per_km,
      fuel_cost_per_km,
      total_per_km_rate,
      raw_delivery_fee_pkr: fee,
      total_delivery_fee_pkr: fee,
      currency: 'PKR',
      store_origin: STORE_ORIGIN_NAME,
    };
  }

  let extra_km = 0;
  let raw_delivery_fee_pkr = config.base_fare_pkr;

  if (normalizedDistance > config.free_base_distance_km) {
    extra_km = Number(
      (normalizedDistance - config.free_base_distance_km).toFixed(1)
    );
    raw_delivery_fee_pkr =
      config.base_fare_pkr + extra_km * raw_total_per_km_rate;
  }

  // Modest bulk handling for heavy 6+ kg multi-cooler / multi-giftset rider dispatches
  if (effectiveWeightKg > 6) {
    raw_delivery_fee_pkr += 50;
  }

  const total_delivery_fee_pkr = roundToNearestTenPkr(raw_delivery_fee_pkr);

  return {
    deliverable: true,
    delivery_zone: 'local',
    delivery_tier_label: profile.tierLabel,
    estimated_days: profile.estimatedDays,
    parcel_weight_kg: effectiveWeightKg,
    distance_km: normalizedDistance,
    base_fare_pkr: config.base_fare_pkr,
    free_base_distance_km: config.free_base_distance_km,
    extra_km,
    current_petrol_price_pkr: config.current_petrol_price_pkr,
    bike_fuel_average_km_per_liter: config.bike_fuel_average_km_per_liter,
    maintenance_and_rider_margin_per_km:
      config.maintenance_and_rider_margin_per_km,
    fuel_cost_per_km,
    total_per_km_rate,
    raw_delivery_fee_pkr: Number(raw_delivery_fee_pkr.toFixed(2)),
    total_delivery_fee_pkr,
    currency: 'PKR',
    store_origin: STORE_ORIGIN_NAME,
  };
}
