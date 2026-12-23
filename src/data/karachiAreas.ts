export type LocationZone = 'local' | 'nationwide' | 'international';

export type CourierCorridor =
  | 'karachi_local'
  | 'sindh_intercity'
  | 'south_punjab'
  | 'central_punjab'
  | 'federal_north'
  | 'kpk_hazara'
  | 'balochistan_remote'
  | 'gcc_express'
  | 'worldwide_air';

export interface KarachiNeighborhood {
  id: string;
  label: string;
  lat: number;
  lng: number;
  zone?: LocationZone;
  outsideKarachi?: boolean;
  courierCorridor?: CourierCorridor;
  baseCourierPkr?: number;
  estimatedDays?: string;
}

export const KARACHI_HUB_COORDINATES = {
  lat: 24.9887,
  lng: 67.0652,
  label: 'Sector 7D/1 North Karachi',
};

/**
 * Strips any legacy courier tags like "(Nationwide COD)" or "(Worldwide Shipping)"
 * so customer location badges always show clean city/area names.
 */
export function cleanLocationDisplayLabel(rawLabel?: string | null): string {
  if (!rawLabel) return '';
  return rawLabel
    .replace(/\s*\((?:Nationwide COD|Worldwide Shipping|Worldwide Express|Worldwide)\)\s*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export const KARACHI_NEIGHBORHOODS: KarachiNeighborhood[] = [
  // All-Pakistan Major Cities (Clean city names, modeled on TCS / Leopards / PostEx Zones from Karachi)
  { id: 'pk-lahore', label: 'Lahore', lat: 31.5204, lng: 74.3587, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'central_punjab', baseCourierPkr: 350, estimatedDays: '2–3 Days' },
  { id: 'pk-islamabad', label: 'Islamabad', lat: 33.6844, lng: 73.0479, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'federal_north', baseCourierPkr: 380, estimatedDays: '2–4 Days' },
  { id: 'pk-rawalpindi', label: 'Rawalpindi', lat: 33.5651, lng: 73.0169, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'federal_north', baseCourierPkr: 380, estimatedDays: '2–4 Days' },
  { id: 'pk-hyderabad', label: 'Hyderabad', lat: 25.396, lng: 68.3578, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'sindh_intercity', baseCourierPkr: 250, estimatedDays: '1–2 Days' },
  { id: 'pk-faisalabad', label: 'Faisalabad', lat: 31.4504, lng: 73.135, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'central_punjab', baseCourierPkr: 350, estimatedDays: '2–3 Days' },
  { id: 'pk-multan', label: 'Multan', lat: 30.1575, lng: 71.5249, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'south_punjab', baseCourierPkr: 320, estimatedDays: '2–3 Days' },
  { id: 'pk-peshawar', label: 'Peshawar', lat: 34.0151, lng: 71.5249, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'kpk_hazara', baseCourierPkr: 420, estimatedDays: '3–4 Days' },
  { id: 'pk-quetta', label: 'Quetta', lat: 30.1798, lng: 66.975, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'balochistan_remote', baseCourierPkr: 470, estimatedDays: '3–5 Days' },
  { id: 'pk-gujranwala', label: 'Gujranwala', lat: 32.1877, lng: 74.1945, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'central_punjab', baseCourierPkr: 350, estimatedDays: '2–3 Days' },
  { id: 'pk-sialkot', label: 'Sialkot', lat: 32.4945, lng: 74.5229, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'central_punjab', baseCourierPkr: 350, estimatedDays: '2–3 Days' },
  { id: 'pk-bahawalpur', label: 'Bahawalpur', lat: 29.3544, lng: 71.6911, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'south_punjab', baseCourierPkr: 320, estimatedDays: '2–3 Days' },
  { id: 'pk-sukkur', label: 'Sukkur', lat: 27.7131, lng: 68.8492, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'sindh_intercity', baseCourierPkr: 250, estimatedDays: '1–2 Days' },
  { id: 'pk-abbottabad', label: 'Abbottabad', lat: 34.1688, lng: 73.2215, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'kpk_hazara', baseCourierPkr: 420, estimatedDays: '3–4 Days' },
  { id: 'pk-sargodha', label: 'Sargodha', lat: 32.0836, lng: 72.6711, zone: 'nationwide', outsideKarachi: true, courierCorridor: 'central_punjab', baseCourierPkr: 350, estimatedDays: '2–3 Days' },

  // International / Worldwide Destinations (Clean city / country labels)
  { id: 'intl-uae', label: 'Dubai, United Arab Emirates', lat: 25.2048, lng: 55.2708, zone: 'international', outsideKarachi: true, courierCorridor: 'gcc_express', baseCourierPkr: 3800, estimatedDays: '3–5 Days' },
  { id: 'intl-saudi', label: 'Riyadh, Saudi Arabia', lat: 24.7136, lng: 46.6753, zone: 'international', outsideKarachi: true, courierCorridor: 'gcc_express', baseCourierPkr: 3800, estimatedDays: '3–5 Days' },
  { id: 'intl-uk', label: 'London, United Kingdom', lat: 51.5072, lng: -0.1276, zone: 'international', outsideKarachi: true, courierCorridor: 'worldwide_air', baseCourierPkr: 4500, estimatedDays: '5–8 Days' },
  { id: 'intl-us', label: 'New York, United States', lat: 40.7128, lng: -74.006, zone: 'international', outsideKarachi: true, courierCorridor: 'worldwide_air', baseCourierPkr: 4500, estimatedDays: '5–8 Days' },
  { id: 'intl-ca', label: 'Toronto, Canada', lat: 43.6532, lng: -79.3832, zone: 'international', outsideKarachi: true, courierCorridor: 'worldwide_air', baseCourierPkr: 4500, estimatedDays: '5–8 Days' },
  { id: 'intl-qa', label: 'Doha, Qatar', lat: 25.2854, lng: 51.531, zone: 'international', outsideKarachi: true, courierCorridor: 'gcc_express', baseCourierPkr: 3800, estimatedDays: '3–5 Days' },
  { id: 'intl-kw', label: 'Kuwait City, Kuwait', lat: 29.3759, lng: 47.9774, zone: 'international', outsideKarachi: true, courierCorridor: 'gcc_express', baseCourierPkr: 3800, estimatedDays: '3–5 Days' },
  { id: 'intl-au', label: 'Sydney, Australia', lat: -33.8688, lng: 151.2093, zone: 'international', outsideKarachi: true, courierCorridor: 'worldwide_air', baseCourierPkr: 4800, estimatedDays: '6–9 Days' },

  // Local Karachi Areas (Same / Next-Day Rider Dispatch)
  { id: 'north-karachi', label: 'North Karachi', lat: 24.9887, lng: 67.0652, zone: 'local' },
  { id: 'north-karachi-7d1', label: 'Sector 7D/1, North Karachi', lat: 24.9889, lng: 67.0655, zone: 'local' },
  { id: 'north-karachi-11a', label: 'Sector 11-A, North Karachi', lat: 24.9918, lng: 67.0681, zone: 'local' },
  { id: 'north-karachi-11b', label: 'Sector 11-B, North Karachi', lat: 24.9962, lng: 67.0651, zone: 'local' },
  { id: 'up-more', label: 'UP More / Shahrah-e-Usman', lat: 24.9779, lng: 67.0648, zone: 'local' },
  { id: 'nagan-chowrangi', label: 'Nagan Chowrangi', lat: 24.9675, lng: 67.0672, zone: 'local' },
  { id: 'power-house', label: 'Power House Chowrangi', lat: 25.0012, lng: 67.0664, zone: 'local' },
  { id: 'surjani-town', label: 'Surjani Town', lat: 25.0258, lng: 67.0642, zone: 'local' },
  { id: '4k-chowrangi', label: '4K Chowrangi', lat: 25.0046, lng: 67.0631, zone: 'local' },
  { id: 'shadman-1', label: 'Shadman 1', lat: 24.9685, lng: 67.0589, zone: 'local' },
  { id: 'shadman-town', label: 'Shadman Town', lat: 24.9628, lng: 67.0545, zone: 'local' },
  { id: 'bufferzone', label: 'Bufferzone', lat: 24.9565, lng: 67.0633, zone: 'local' },
  { id: 'north-nazimabad', label: 'North Nazimabad', lat: 24.9389, lng: 67.0398, zone: 'local' },
  { id: 'hyderi', label: 'Hyderi / Block H North Nazimabad', lat: 24.9408, lng: 67.0445, zone: 'local' },
  { id: 'nazimabad', label: 'Nazimabad', lat: 24.9136, lng: 67.0322, zone: 'local' },
  { id: 'fb-area-13', label: 'FB Area Block 13', lat: 24.9367, lng: 67.0801, zone: 'local' },
  { id: 'fb-area-14', label: 'FB Area Block 14', lat: 24.9412, lng: 67.0715, zone: 'local' },
  { id: 'fb-area-15', label: 'FB Area Block 15', lat: 24.9482, lng: 67.0725, zone: 'local' },
  { id: 'fb-area-16', label: 'FB Area Block 16', lat: 24.9462, lng: 67.0819, zone: 'local' },
  { id: 'fb-area-17', label: 'FB Area Block 17', lat: 24.9541, lng: 67.0814, zone: 'local' },
  { id: 'fb-area-18', label: 'FB Area Block 18', lat: 24.9592, lng: 67.0748, zone: 'local' },
  { id: 'water-pump', label: 'Water Pump', lat: 24.9331, lng: 67.0734, zone: 'local' },
  { id: 'ayesha-manzil', label: 'Ayesha Manzil', lat: 24.9255, lng: 67.0638, zone: 'local' },
  { id: 'karimabad', label: 'Karimabad', lat: 24.9182, lng: 67.0575, zone: 'local' },
  { id: 'sharifabad', label: 'Sharifabad', lat: 24.9097, lng: 67.0558, zone: 'local' },
  { id: 'liaquatabad', label: 'Liaquatabad', lat: 24.9012, lng: 67.0488, zone: 'local' },
  { id: 'gulshan-e-maymar', label: 'Gulshan-e-Maymar', lat: 25.0211, lng: 67.1292, zone: 'local' },
  { id: 'scheme-33', label: 'Scheme 33', lat: 24.9629, lng: 67.1436, zone: 'local' },
  { id: 'gulshan-10', label: 'Gulshan-e-Iqbal - Block 10', lat: 24.9147, lng: 67.1066, zone: 'local' },
  { id: 'gulshan-13', label: 'Gulshan-e-Iqbal - Block 13', lat: 24.9182, lng: 67.0928, zone: 'local' },
  { id: 'gulshan-19', label: 'Gulshan-e-Iqbal - Block 19', lat: 24.9315, lng: 67.1243, zone: 'local' },
  { id: 'university-road', label: 'University Road', lat: 24.9242, lng: 67.1049, zone: 'local' },
  { id: 'rashid-minhas-road', label: 'Rashid Minhas Road', lat: 24.9125, lng: 67.1142, zone: 'local' },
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
  { id: 'ii-chundrigar', label: 'I.I. Chundrigar Road', lat: 24.8511, lng: 67.0074, zone: 'local' },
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

export interface DestinationCourierProfile {
  corridor: CourierCorridor;
  tierLabel: string;
  baseRatePkr: number;
  estimatedDays: string;
}

export function resolveDestinationCourierProfile(
  zone: LocationZone,
  areaLabel?: string
): DestinationCourierProfile {
  if (zone === 'local') {
    return {
      corridor: 'karachi_local',
      tierLabel: 'Karachi Express Rider (COD)',
      baseRatePkr: 100,
      estimatedDays: 'Same / Next Day',
    };
  }

  const normalized = cleanLocationDisplayLabel(areaLabel).toLowerCase();
  if (normalized) {
    const exactOrPrefix = KARACHI_NEIGHBORHOODS.find((entry) => {
      if ((entry.zone || 'local') !== zone) return false;
      const cityToken = entry.label.split(',')[0].split('(')[0].split('/')[0].trim().toLowerCase();
      return entry.label.toLowerCase() === normalized || normalized.includes(cityToken);
    });
    if (exactOrPrefix) {
      const cityShort = exactOrPrefix.label.split(',')[0].split('(')[0].trim();
      return {
        corridor:
          exactOrPrefix.courierCorridor ||
          (zone === 'international' ? 'worldwide_air' : 'central_punjab'),
        tierLabel:
          zone === 'international'
            ? `${cityShort} Air Express`
            : `${cityShort} Courier COD`,
        baseRatePkr:
          exactOrPrefix.baseCourierPkr ?? (zone === 'international' ? 4500 : 350),
        estimatedDays:
          exactOrPrefix.estimatedDays || (zone === 'international' ? '5–8 Days' : '2–3 Days'),
      };
    }
  }

  if (zone === 'international') {
    if (
      /dubai|uae|united arab emirates|abu dhabi|sharjah|ajman|saudi|riyadh|jeddah|dammam|makkah|madinah|qatar|doha|kuwait|oman|muscat|bahrain|manama/.test(
        normalized
      )
    ) {
      return {
        corridor: 'gcc_express',
        tierLabel: 'GCC Air Express',
        baseRatePkr: 3800,
        estimatedDays: '3–5 Days',
      };
    }
    return {
      corridor: 'worldwide_air',
      tierLabel: 'Worldwide Air Express',
      baseRatePkr: 4500,
      estimatedDays: '5–8 Days',
    };
  }

  // Province/city corridor matching for all Pakistan cities & areas
  if (/hyderabad|jamshoro|sukkur|larkana|mirpurkhas|nawabshah|shaheed benazirabad|thatta|badin|dadu|khairpur|jacobabad|shikarpur|tando|umerkot|sindh/.test(normalized)) {
    return {
      corridor: 'sindh_intercity',
      tierLabel: 'Sindh Inter-City Courier (COD)',
      baseRatePkr: 250,
      estimatedDays: '1–2 Days',
    };
  }
  if (/multan|bahawalpur|rahim yar|dg khan|dera ghazi|sahiwal|vehari|khanewal|lodhran|muzaffargarh|rajanpur|pakpattan/.test(normalized)) {
    return {
      corridor: 'south_punjab',
      tierLabel: 'South Punjab Courier (COD)',
      baseRatePkr: 320,
      estimatedDays: '2–3 Days',
    };
  }
  if (/islamabad|rawalpindi|chaklala|taxila|wah|attock|murree|kahuta/.test(normalized)) {
    return {
      corridor: 'federal_north',
      tierLabel: 'Islamabad / Rawalpindi Courier (COD)',
      baseRatePkr: 380,
      estimatedDays: '2–4 Days',
    };
  }
  if (/peshawar|abbottabad|mardan|swat|mingora|mansehra|kohat|nowshera|charsadda|haripur|bannu|dera ismail|kpk|khyber/.test(normalized)) {
    return {
      corridor: 'kpk_hazara',
      tierLabel: 'KPK Express Courier (COD)',
      baseRatePkr: 420,
      estimatedDays: '3–4 Days',
    };
  }
  if (/quetta|gwadar|turbat|khuzdar|sibi|zhob|chaman|balochistan|gilgit|skardu|hunza|muzaffarabad|mirpur|azad kashmir|kotli|rawalakot|bhimber/.test(normalized)) {
    return {
      corridor: 'balochistan_remote',
      tierLabel: 'Remote Corridor Courier (COD)',
      baseRatePkr: 470,
      estimatedDays: '3–5 Days',
    };
  }
  if (/lahore|faisalabad|gujranwala|sialkot|sargodha|jhelum|gujrat|kasur|sheikhupura|okara|chichawatni|chiniot|jhang|mandi bahauddin|hafizabad|narowal|bhakkar|mianwali|chakwal|punjab/.test(normalized)) {
    return {
      corridor: 'central_punjab',
      tierLabel: 'Punjab Express Courier (COD)',
      baseRatePkr: 350,
      estimatedDays: '2–3 Days',
    };
  }

  return {
    corridor: 'central_punjab',
    tierLabel: 'Pakistan Express Courier (COD)',
    baseRatePkr: 350,
    estimatedDays: '2–4 Days',
  };
}

export function estimateProductUnitWeightKg(
  category?: string,
  title?: string
): number {
  const lowerTitle = (title || '').toLowerCase();
  if (category === 'Giftsets') {
    return lowerTitle.includes('5-piece') || lowerTitle.includes('tgs002') ? 5.0 : 4.5;
  }
  if (category === 'Water Coolers') {
    return lowerTitle.includes('11 ltr') || lowerTitle.includes('11.0l') || lowerTitle.includes('tc001') ? 3.0 : 2.5;
  }
  if (category === 'Insulated Hotpots') {
    if (lowerTitle.includes('3-pcs') || lowerTitle.includes('set')) return 3.0;
    if (lowerTitle.includes('large') || lowerTitle.includes('7500')) return 2.5;
    return 1.8;
  }
  if (
    lowerTitle.includes('2 ltr') ||
    lowerTitle.includes('1.9 ltr') ||
    lowerTitle.includes('2.0l') ||
    lowerTitle.includes('1.9l')
  ) {
    return 1.5;
  }
  return 1.0;
}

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
