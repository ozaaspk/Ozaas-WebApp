import { City, Country, State } from 'country-state-city';
import { getDetailedAreasForCity } from '../src/data/cityAreasStreets.ts';
import type { LocationZone } from '../src/data/karachiAreas.ts';

export interface CountryDirectoryEntry {
  code: string;
  name: string;
  flag: string;
  zone: LocationZone;
  phonecode: string;
  lat: number;
  lng: number;
}

export interface StateDirectoryEntry {
  code: string;
  name: string;
  countryCode: string;
  lat: number;
  lng: number;
}

export interface CityDirectoryEntry {
  name: string;
  stateCode: string;
  countryCode: string;
  lat: number;
  lng: number;
  isKarachi: boolean;
}

const PRIORITY_COUNTRY_ORDER = [
  'PK',
  'AE',
  'SA',
  'GB',
  'US',
  'CA',
  'QA',
  'KW',
  'OM',
  'BH',
  'AU',
  'DE',
  'TR',
  'MY',
];

function countryCodeToFlag(isoCode: string): string {
  const clean = isoCode.trim().toUpperCase();
  if (clean.length !== 2) return '🌐';
  return String.fromCodePoint(
    ...clean.split('').map((ch) => 127397 + ch.charCodeAt(0))
  );
}

let cachedCountries: CountryDirectoryEntry[] | null = null;
const cachedStatesByCountry = new Map<string, StateDirectoryEntry[]>();
const cachedCitiesByState = new Map<string, CityDirectoryEntry[]>();

export function listAllCountries(query?: string): CountryDirectoryEntry[] {
  if (!cachedCountries) {
    const raw = Country.getAllCountries();
    const mapped: CountryDirectoryEntry[] = raw.map((c) => ({
      code: c.isoCode,
      name: c.name,
      flag: c.flag || countryCodeToFlag(c.isoCode),
      zone: c.isoCode === 'PK' ? 'nationwide' : 'international',
      phonecode: c.phonecode || '',
      lat: Number(c.latitude) || 0,
      lng: Number(c.longitude) || 0,
    }));

    const priorityMap = new Map(
      PRIORITY_COUNTRY_ORDER.map((code, idx) => [code, idx])
    );

    mapped.sort((a, b) => {
      const pa = priorityMap.get(a.code);
      const pb = priorityMap.get(b.code);
      if (pa !== undefined && pb !== undefined) return pa - pb;
      if (pa !== undefined) return -1;
      if (pb !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });

    cachedCountries = mapped;
  }

  const q = (query || '').trim().toLowerCase();
  if (!q) return cachedCountries;
  return cachedCountries.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase() === q
  );
}

export function listStatesByCountry(
  countryCode: string,
  query?: string
): StateDirectoryEntry[] {
  const code = countryCode.trim().toUpperCase();
  let list = cachedStatesByCountry.get(code);

  if (!list) {
    const rawStates = State.getStatesOfCountry(code);
    const countryObj = Country.getCountryByCode(code);
    const fallbackLat = Number(countryObj?.latitude) || 0;
    const fallbackLng = Number(countryObj?.longitude) || 0;

    if (rawStates.length > 0) {
      list = rawStates.map((s) => ({
        code: s.isoCode,
        name: s.name,
        countryCode: code,
        lat: Number(s.latitude) || fallbackLat,
        lng: Number(s.longitude) || fallbackLng,
      }));
      // Put Sindh & Punjab & Islamabad at the very top for Pakistan, else alphabetical
      if (code === 'PK') {
        const pkPriority: Record<string, number> = {
          SD: 0,
          PB: 1,
          IS: 2,
          KP: 3,
          BA: 4,
          JK: 5,
          GB: 6,
          TA: 7,
        };
        list.sort(
          (a, b) => (pkPriority[a.code] ?? 99) - (pkPriority[b.code] ?? 99)
        );
      } else {
        list.sort((a, b) => a.name.localeCompare(b.name));
      }
    } else {
      // Tiny countries / territories without admin subdivisions get a virtual single state
      list = [
        {
          code: '_ALL',
          name: countryObj?.name || code,
          countryCode: code,
          lat: fallbackLat,
          lng: fallbackLng,
        },
      ];
    }

    cachedStatesByCountry.set(code, list);
  }

  const q = (query || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase() === q
  );
}

export function listCitiesByState(
  countryCode: string,
  stateCode: string,
  query?: string
): CityDirectoryEntry[] {
  const cCode = countryCode.trim().toUpperCase();
  const sCode = stateCode.trim();
  const cacheKey = `${cCode}:${sCode}`;
  let list = cachedCitiesByState.get(cacheKey);

  if (!list) {
    const rawCities =
      sCode === '_ALL'
        ? City.getCitiesOfCountry(cCode) || []
        : City.getCitiesOfState(cCode, sCode);

    const stateObj = State.getStateByCodeAndCountry(sCode, cCode);
    const countryObj = Country.getCountryByCode(cCode);
    const fallbackLat =
      Number(stateObj?.latitude) || Number(countryObj?.latitude) || 0;
    const fallbackLng =
      Number(stateObj?.longitude) || Number(countryObj?.longitude) || 0;

    if (rawCities.length > 0) {
      const seen = new Set<string>();
      list = [];
      for (const ct of rawCities) {
        const cleanName = ct.name.trim();
        const key = cleanName.toLowerCase();
        if (!cleanName || seen.has(key)) continue;
        seen.add(key);
        list.push({
          name: cleanName,
          stateCode: sCode,
          countryCode: cCode,
          lat: Number(ct.latitude) || fallbackLat,
          lng: Number(ct.longitude) || fallbackLng,
          isKarachi: cCode === 'PK' && key === 'karachi',
        });
      }

      // Pin major cities at top for Pakistan states while keeping all cities alphabetically searchable
      if (cCode === 'PK') {
        const majorOrder: Record<string, number> = {
          karachi: 0,
          hyderabad: 1,
          sukkur: 2,
          larkana: 3,
          mirpurkhas: 4,
          nawabshah: 5,
          lahore: 0,
          faisalabad: 1,
          rawalpindi: 2,
          multan: 3,
          gujranwala: 4,
          sialkot: 5,
          bahawalpur: 6,
          sargodha: 7,
          islamabad: 0,
          peshawar: 0,
          abbottabad: 1,
          mardan: 2,
          mingora: 3,
          quetta: 0,
          gwadar: 1,
          turbat: 2,
          gilgit: 0,
          skardu: 1,
          muzaffarabad: 0,
          mirpur: 1,
        };
        list.sort((a, b) => {
          const pa = majorOrder[a.name.toLowerCase()];
          const pb = majorOrder[b.name.toLowerCase()];
          if (pa !== undefined && pb !== undefined) return pa - pb;
          if (pa !== undefined) return -1;
          if (pb !== undefined) return 1;
          return a.name.localeCompare(b.name);
        });
      } else {
        list.sort((a, b) => a.name.localeCompare(b.name));
      }
    } else {
      // Fallback city entry using state/country name when a small territory has no sub-cities
      list = [
        {
          name: stateObj?.name || countryObj?.name || cCode,
          stateCode: sCode,
          countryCode: cCode,
          lat: fallbackLat,
          lng: fallbackLng,
          isKarachi: false,
        },
      ];
    }

    cachedCitiesByState.set(cacheKey, list);
  }

  const q = (query || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter((c) => c.name.toLowerCase().includes(q));
}

export function listAreasForCity(
  countryCode: string,
  stateCode: string,
  cityName: string,
  query?: string
) {
  const cities = listCitiesByState(countryCode, stateCode);
  const matchedCity = cities.find(
    (c) => c.name.toLowerCase() === cityName.trim().toLowerCase()
  );
  const baseLat = matchedCity?.lat ?? 24.9887;
  const baseLng = matchedCity?.lng ?? 67.0652;
  const allAreas = getDetailedAreasForCity(
    cityName,
    countryCode,
    baseLat,
    baseLng
  );

  const q = (query || '').trim().toLowerCase();
  if (!q) return allAreas;
  return allAreas.filter(
    (a) =>
      a.label.toLowerCase().includes(q) ||
      a.type.toLowerCase().includes(q)
  );
}
