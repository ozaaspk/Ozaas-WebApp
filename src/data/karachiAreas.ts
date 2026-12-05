export type LocationZone = 'local' | 'nationwide' | 'international';

export interface KarachiNeighborhood {
  id: string;
  label: string;
  lat: number;
  lng: number;
  zone?: LocationZone;
  outsideKarachi?: boolean;
}

export const KARACHI_HUB_COORDINATES = {
  lat: 24.9887,
  lng: 67.0652,
  label: 'Sector 7D/1 North Karachi',
};

export const KARACHI_NEIGHBORHOODS: KarachiNeighborhood[] = [
  // All-Pakistan Major Cities (Nationwide COD)
  { id: 'pk-lahore', label: 'Lahore, Punjab (Nationwide COD)', lat: 31.5204, lng: 74.3587, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-islamabad', label: 'Islamabad, Capital Territory (Nationwide COD)', lat: 33.6844, lng: 73.0479, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-rawalpindi', label: 'Rawalpindi, Punjab (Nationwide COD)', lat: 33.5651, lng: 73.0169, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-hyderabad', label: 'Hyderabad, Sindh (Nationwide COD)', lat: 25.396, lng: 68.3578, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-faisalabad', label: 'Faisalabad, Punjab (Nationwide COD)', lat: 31.4504, lng: 73.135, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-multan', label: 'Multan, Punjab (Nationwide COD)', lat: 30.1575, lng: 71.5249, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-peshawar', label: 'Peshawar, KPK (Nationwide COD)', lat: 34.0151, lng: 71.5249, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-quetta', label: 'Quetta, Balochistan (Nationwide COD)', lat: 30.1798, lng: 66.975, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-gujranwala', label: 'Gujranwala, Punjab (Nationwide COD)', lat: 32.1877, lng: 74.1945, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-sialkot', label: 'Sialkot, Punjab (Nationwide COD)', lat: 32.4945, lng: 74.5229, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-bahawalpur', label: 'Bahawalpur, Punjab (Nationwide COD)', lat: 29.3544, lng: 71.6911, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-sukkur', label: 'Sukkur, Sindh (Nationwide COD)', lat: 27.7131, lng: 68.8492, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-abbottabad', label: 'Abbottabad, KPK (Nationwide COD)', lat: 34.1688, lng: 73.2215, zone: 'nationwide', outsideKarachi: true },
  { id: 'pk-other-city', label: 'Other City in Pakistan (Nationwide COD)', lat: 30.3753, lng: 69.3451, zone: 'nationwide', outsideKarachi: true },

  // International / Worldwide Destinations
  { id: 'intl-uae', label: 'United Arab Emirates / Dubai (Worldwide)', lat: 25.2048, lng: 55.2708, zone: 'international', outsideKarachi: true },
  { id: 'intl-saudi', label: 'Saudi Arabia / Riyadh & Jeddah (Worldwide)', lat: 24.7136, lng: 46.6753, zone: 'international', outsideKarachi: true },
  { id: 'intl-uk', label: 'United Kingdom (Worldwide Shipping)', lat: 51.5072, lng: -0.1276, zone: 'international', outsideKarachi: true },
  { id: 'intl-us', label: 'United States (Worldwide Shipping)', lat: 40.7128, lng: -74.006, zone: 'international', outsideKarachi: true },
  { id: 'intl-ca', label: 'Canada (Worldwide Shipping)', lat: 43.6532, lng: -79.3832, zone: 'international', outsideKarachi: true },
  { id: 'intl-qa', label: 'Qatar / Doha (Worldwide Shipping)', lat: 25.2854, lng: 51.531, zone: 'international', outsideKarachi: true },
  { id: 'intl-kw', label: 'Kuwait (Worldwide Shipping)', lat: 29.3759, lng: 47.9774, zone: 'international', outsideKarachi: true },
  { id: 'intl-au', label: 'Australia (Worldwide Shipping)', lat: -33.8688, lng: 151.2093, zone: 'international', outsideKarachi: true },
  { id: 'intl-worldwide', label: 'Other Country (Worldwide Express)', lat: 48.8566, lng: 2.3522, zone: 'international', outsideKarachi: true },

  // Local Karachi Areas (Same / Next-Day Rider Dispatch)
  { id: 'north-karachi', label: 'North Karachi', lat: 24.9887, lng: 67.0652, zone: 'local' },
  { id: 'surjani-town', label: 'Surjani Town', lat: 25.0258, lng: 67.0642, zone: 'local' },
  { id: '4k-chowrangi', label: '4K Chowrangi', lat: 25.0046, lng: 67.0631, zone: 'local' },
  { id: 'shadman-1', label: 'Shadman 1', lat: 24.9685, lng: 67.0589, zone: 'local' },
  { id: 'shadman-town', label: 'Shadman Town', lat: 24.9628, lng: 67.0545, zone: 'local' },
  { id: 'bufferzone', label: 'Bufferzone', lat: 24.9565, lng: 67.0633, zone: 'local' },
  { id: 'north-nazimabad', label: 'North Nazimabad', lat: 24.9389, lng: 67.0398, zone: 'local' },
  { id: 'nazimabad', label: 'Nazimabad', lat: 24.9136, lng: 67.0322, zone: 'local' },
  { id: 'fb-area-13', label: 'FB Area Block 13', lat: 24.9367, lng: 67.0801, zone: 'local' },
  { id: 'fb-area-14', label: 'FB Area Block 14', lat: 24.9412, lng: 67.0715, zone: 'local' },
  { id: 'fb-area-15', label: 'FB Area Block 15', lat: 24.9482, lng: 67.0725, zone: 'local' },
  { id: 'fb-area-16', label: 'FB Area Block 16', lat: 24.9462, lng: 67.0819, zone: 'local' },
  { id: 'fb-area-17', label: 'FB Area Block 17', lat: 24.9541, lng: 67.0814, zone: 'local' },
  { id: 'fb-area-18', label: 'FB Area Block 18', lat: 24.9592, lng: 67.0748, zone: 'local' },
  { id: 'water-pump', label: 'Water Pump', lat: 24.9331, lng: 67.0734, zone: 'local' },
  { id: 'ayesha-manzil', label: 'Ayesha Manzil', lat: 24.9255, lng: 67.0638, zone: 'local' },
  { id: 'sharifabad', label: 'Sharifabad', lat: 24.9097, lng: 67.0558, zone: 'local' },
  { id: 'liaquatabad', label: 'Liaquatabad', lat: 24.9012, lng: 67.0488, zone: 'local' },
  { id: 'gulshan-e-maymar', label: 'Gulshan-e-Maymar', lat: 25.0211, lng: 67.1292, zone: 'local' },
  { id: 'scheme-33', label: 'Scheme 33', lat: 24.9629, lng: 67.1436, zone: 'local' },
  { id: 'gulshan-10', label: 'Gulshan-e-Iqbal - Block 10', lat: 24.9147, lng: 67.1066, zone: 'local' },
  { id: 'gulshan-13', label: 'Gulshan-e-Iqbal - Block 13', lat: 24.9182, lng: 67.0928, zone: 'local' },
  { id: 'gulshan-19', label: 'Gulshan-e-Iqbal - Block 19', lat: 24.9315, lng: 67.1243, zone: 'local' },
  { id: 'hassan-square', label: 'Hassan Square', lat: 24.9058, lng: 67.0772, zone: 'local' },
  { id: 'jauhar-1', label: 'Gulistan-e-Johar - Block 1', lat: 24.9225, lng: 67.1268, zone: 'local' },
  { id: 'jauhar-2', label: 'Gulistan-e-Johar - Block 2', lat: 24.9248, lng: 67.1331, zone: 'local' },
  { id: 'jauhar-3', label: 'Gulistan-e-Johar - Block 3', lat: 24.9286, lng: 67.1404, zone: 'local' },
  { id: 'jauhar-12', label: 'Gulistan-e-Johar - Block 12', lat: 24.9128, lng: 67.1361, zone: 'local' },
  { id: 'jauhar-13', label: 'Gulistan-e-Johar - Block 13', lat: 24.9102, lng: 67.1294, zone: 'local' },
  { id: 'jauhar-14', label: 'Gulistan-e-Johar - Block 14', lat: 24.9061, lng: 67.1246, zone: 'local' },
  { id: 'askari-4', label: 'Askari 4', lat: 24.9015, lng: 67.1185, zone: 'local' },
  { id: 'bahadurabad', label: 'Bahadurabad', lat: 24.8819, lng: 67.0684, zone: 'local' },
  { id: 'pechs', label: 'PECHS', lat: 24.8722, lng: 67.0581, zone: 'local' },
  { id: 'tariq-road', label: 'Tariq Road', lat: 24.8725, lng: 67.0609, zone: 'local' },
  { id: 'saddar', label: 'Saddar', lat: 24.8607, lng: 67.0289, zone: 'local' },
  { id: 'garden', label: 'Garden East / West', lat: 24.8758, lng: 67.0252, zone: 'local' },
  { id: 'shahrah-e-faisal', label: 'Shahrah-e-Faisal', lat: 24.8691, lng: 67.0815, zone: 'local' },
  { id: 'defence-view-1', label: 'Defence View Phase 1', lat: 24.8428, lng: 67.0751, zone: 'local' },
  { id: 'clifton', label: 'Clifton (Blocks 1–9)', lat: 24.8138, lng: 67.0299, zone: 'local' },
  { id: 'dha-phase-4', label: 'DHA Phase 4', lat: 24.8286, lng: 67.0668, zone: 'local' },
  { id: 'dha-phase-5', label: 'DHA Phase 5', lat: 24.8058, lng: 67.0439, zone: 'local' },
  { id: 'dha-phase-6', label: 'DHA Phase 6', lat: 24.7966, lng: 67.0642, zone: 'local' },
  { id: 'dha-phase-7', label: 'DHA Phase 7', lat: 24.8147, lng: 67.0793, zone: 'local' },
  { id: 'dha-phase-8', label: 'DHA Phase 8', lat: 24.7772, lng: 67.0681, zone: 'local' },
  { id: 'shah-faisal', label: 'Shah Faisal Colony', lat: 24.8825, lng: 67.1489, zone: 'local' },
  { id: 'model-colony', label: 'Model Colony', lat: 24.9008, lng: 67.1856, zone: 'local' },
  { id: 'malir', label: 'Malir', lat: 24.8937, lng: 67.2066, zone: 'local' },
  { id: 'korangi', label: 'Korangi', lat: 24.8364, lng: 67.1369, zone: 'local' },
  { id: 'landhi', label: 'Landhi', lat: 24.8442, lng: 67.1981, zone: 'local' },
  { id: 'bahria-town', label: 'Bahria Town Karachi', lat: 25.0085, lng: 67.3264, zone: 'local' },
];

export function isWithinKarachiBounds(lat: number, lng: number): boolean {
  return lat >= 24.72 && lat <= 25.30 && lng >= 66.70 && lng <= 67.48;
}

export function isWithinPakistanBounds(lat: number, lng: number): boolean {
  return lat >= 23.5 && lat <= 37.2 && lng >= 60.8 && lng <= 77.9;
}

export function detectDeliveryZoneFromCoords(lat: number, lng: number): LocationZone {
  if (isWithinKarachiBounds(lat, lng)) return 'local';
  if (isWithinPakistanBounds(lat, lng)) return 'nationwide';
  return 'international';
}

export function findNearestKarachiNeighborhood(
  lat: number,
  lng: number
): KarachiNeighborhood {
  const zone = detectDeliveryZoneFromCoords(lat, lng);
  const candidates = KARACHI_NEIGHBORHOODS.filter(
    (area) => (area.zone || 'local') === zone
  );
  const pool = candidates.length > 0 ? candidates : KARACHI_NEIGHBORHOODS;

  let best = pool[0];
  let minDist = Number.POSITIVE_INFINITY;

  for (const area of pool) {
    const dLat = area.lat - lat;
    const dLng = area.lng - lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < minDist) {
      minDist = distSq;
      best = area;
    }
  }

  return best;
}
