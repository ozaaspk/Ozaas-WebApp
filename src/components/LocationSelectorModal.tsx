import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Building2,
  Check,
  ChevronRight,
  Globe,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  cleanLocationDisplayLabel,
  detectDeliveryZoneFromCoords,
  findNearestKarachiNeighborhood,
  isWithinKarachiBounds,
  KARACHI_HUB_COORDINATES,
  LocationZone,
} from '../data/karachiAreas';
import type { CityAreaOption } from '../data/cityAreasStreets';

const GOOGLE_MAPS_API_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';
const HAS_MAPS_KEY = Boolean(GOOGLE_MAPS_API_KEY);

const LocationMapPreview = lazy(() =>
  import('./LocationMapPreview').then((m) => ({ default: m.LocationMapPreview }))
);

interface MapCameraState {
  center: { lat: number; lng: number };
  zoom: number;
}

const DEFAULT_CAMERA: MapCameraState = {
  center: {
    lat: KARACHI_HUB_COORDINATES.lat,
    lng: KARACHI_HUB_COORDINATES.lng,
  },
  zoom: 12,
};

type HierarchyStep = 'country' | 'state' | 'city' | 'area';

interface CountryOption {
  code: string;
  name: string;
  flag: string;
  zone: LocationZone;
  phonecode: string;
  lat: number;
  lng: number;
}

interface StateOption {
  code: string;
  name: string;
  countryCode: string;
  lat: number;
  lng: number;
}

interface CityOption {
  name: string;
  stateCode: string;
  countryCode: string;
  lat: number;
  lng: number;
  isKarachi: boolean;
}

// Client-side memory cache so revisiting any country/state/city is instantaneous
let cachedCountriesList: CountryOption[] | null = null;
const cachedStatesMap = new Map<string, StateOption[]>();
const cachedCitiesMap = new Map<string, CityOption[]>();
const cachedAreasMap = new Map<string, CityAreaOption[]>();

export const LocationSelectorModal: React.FC = () => {
  const {
    customerLocation,
    isLocationModalOpen,
    closeLocationModal,
    confirmCustomerLocation,
  } = useStore();

  const [step, setStep] = useState<HierarchyStep>('country');
  const [searchTerm, setSearchTerm] = useState('');

  const [countries, setCountries] = useState<CountryOption[]>(
    () => cachedCountriesList || []
  );
  const [states, setStates] = useState<StateOption[]>([]);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [areas, setAreas] = useState<CityAreaOption[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);

  const [selectedCountry, setSelectedCountry] = useState<CountryOption | null>(null);
  const [selectedState, setSelectedState] = useState<StateOption | null>(null);
  const [selectedCity, setSelectedCity] = useState<CityOption | null>(null);
  const [selectedArea, setSelectedArea] = useState<CityAreaOption | null>(null);
  const [streetDetail, setStreetDetail] = useState('');

  const [selectedAreaLabel, setSelectedAreaLabel] = useState<string>(
    cleanLocationDisplayLabel(customerLocation?.areaLabel)
  );
  const [formattedAddress, setFormattedAddress] = useState<string>(
    cleanLocationDisplayLabel(customerLocation?.formattedAddress)
  );
  const [pinPosition, setPinPosition] = useState<{ lat: number; lng: number }>({
    lat: customerLocation?.lat ?? KARACHI_HUB_COORDINATES.lat,
    lng: customerLocation?.lng ?? KARACHI_HUB_COORDINATES.lng,
  });
  const [deliveryZone, setDeliveryZone] = useState<LocationZone>(
    customerLocation?.deliveryZone || 'local'
  );
  const [locationSource, setLocationSource] = useState<
    'gps' | 'dropdown' | 'map-pin'
  >(customerLocation?.source || 'dropdown');

  const [cameraProps, setCameraProps] = useState<MapCameraState>(() =>
    customerLocation
      ? {
          center: { lat: customerLocation.lat, lng: customerLocation.lng },
          zoom:
            customerLocation.deliveryZone === 'international'
              ? 6
              : customerLocation.deliveryZone === 'nationwide'
              ? 10
              : 14,
        }
      : DEFAULT_CAMERA
  );

  const [showMapPreview, setShowMapPreview] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [geoNotice, setGeoNotice] = useState('');
  const [hasConfirmedPinOrArea, setHasConfirmedPinOrArea] = useState<boolean>(
    Boolean(customerLocation?.confirmed)
  );

  const autoTriggeredRef = useRef(false);
  const reverseGeocodeIdRef = useRef(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const loadCountries = useCallback(async () => {
    if (cachedCountriesList) {
      setCountries(cachedCountriesList);
      return;
    }
    setIsLoadingList(true);
    try {
      const resp = await fetch('/api/locations/countries');
      const data = (await resp.json()) as { countries?: CountryOption[] };
      const list = Array.isArray(data.countries) ? data.countries : [];
      cachedCountriesList = list;
      setCountries(list);
    } catch {
      setGeoNotice('Unable to load countries list. Please check your connection.');
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  const loadStates = useCallback(async (countryCode: string) => {
    const key = countryCode.toUpperCase();
    const cached = cachedStatesMap.get(key);
    if (cached) {
      setStates(cached);
      return;
    }
    setIsLoadingList(true);
    try {
      const resp = await fetch(
        `/api/locations/states?countryCode=${encodeURIComponent(key)}`
      );
      const data = (await resp.json()) as { states?: StateOption[] };
      const list = Array.isArray(data.states) ? data.states : [];
      cachedStatesMap.set(key, list);
      setStates(list);
    } catch {
      setGeoNotice('Unable to load states for this country.');
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  const loadCities = useCallback(async (countryCode: string, stateCode: string) => {
    const key = `${countryCode.toUpperCase()}:${stateCode}`;
    const cached = cachedCitiesMap.get(key);
    if (cached) {
      setCities(cached);
      return;
    }
    setIsLoadingList(true);
    try {
      const resp = await fetch(
        `/api/locations/cities?countryCode=${encodeURIComponent(
          countryCode.toUpperCase()
        )}&stateCode=${encodeURIComponent(stateCode)}`
      );
      const data = (await resp.json()) as { cities?: CityOption[] };
      const list = Array.isArray(data.cities) ? data.cities : [];
      cachedCitiesMap.set(key, list);
      setCities(list);
    } catch {
      setGeoNotice('Unable to load cities for this state.');
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  const loadAreas = useCallback(
    async (countryCode: string, stateCode: string, cityName: string) => {
      const key = `${countryCode.toUpperCase()}:${stateCode}:${cityName.toLowerCase()}`;
      const cached = cachedAreasMap.get(key);
      if (cached) {
        setAreas(cached);
        return;
      }
      setIsLoadingList(true);
      try {
        const resp = await fetch(
          `/api/locations/areas?countryCode=${encodeURIComponent(
            countryCode.toUpperCase()
          )}&stateCode=${encodeURIComponent(stateCode)}&cityName=${encodeURIComponent(
            cityName
          )}`
        );
        const data = (await resp.json()) as { areas?: CityAreaOption[] };
        const list = Array.isArray(data.areas) ? data.areas : [];
        cachedAreasMap.set(key, list);
        setAreas(list);
      } catch {
        setGeoNotice('Unable to load areas and streets for this city.');
      } finally {
        setIsLoadingList(false);
      }
    },
    []
  );

  const reverseGeocodeCoords = useCallback(
    async (lat: number, lng: number, source: 'gps' | 'map-pin') => {
      const reqId = ++reverseGeocodeIdRef.current;
      const inferredZone = detectDeliveryZoneFromCoords(lat, lng);
      setPinPosition({ lat, lng });
      setCameraProps({
        center: { lat, lng },
        zoom:
          inferredZone === 'international'
            ? 6
            : inferredZone === 'nationwide'
            ? 11
            : 15,
      });
      setLocationSource(source);
      setHasConfirmedPinOrArea(true);

      try {
        const resp = await fetch('/api/location/reverse-geocode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng }),
        });
        const data = (await resp.json()) as {
          areaLabel?: string;
          formattedAddress?: string;
          deliveryZone?: LocationZone;
          quotaExceeded?: boolean;
        };

        if (reqId !== reverseGeocodeIdRef.current) return;

        if (data.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }

        if (data.areaLabel) {
          setSelectedAreaLabel(cleanLocationDisplayLabel(data.areaLabel));
        }
        if (data.formattedAddress) {
          setFormattedAddress(cleanLocationDisplayLabel(data.formattedAddress));
        }
        const resolvedZone = data.deliveryZone || inferredZone;
        setDeliveryZone(resolvedZone);
      } catch {
        if (reqId !== reverseGeocodeIdRef.current) return;
        const inBounds = isWithinKarachiBounds(lat, lng);
        const nearest = findNearestKarachiNeighborhood(lat, lng);
        const fallbackZone = nearest.zone || inferredZone;
        const cleanNearest = cleanLocationDisplayLabel(nearest.label);
        setDeliveryZone(fallbackZone);
        setSelectedAreaLabel(cleanNearest);
        setFormattedAddress(
          inBounds ? `${cleanNearest}, Karachi` : cleanNearest
        );
      }
    },
    []
  );

  const detectCurrentLocation = useCallback(
    (isAutoPrompt = false) => {
      if (typeof window === 'undefined' || !('geolocation' in navigator)) {
        if (!isAutoPrompt) {
          setGeoNotice(
            'Location detection is not supported in this browser. Choose your country below.'
          );
        }
        return;
      }

      setIsGettingLocation(true);
      setGeoNotice('');

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          await reverseGeocodeCoords(latitude, longitude, 'gps');
          setIsGettingLocation(false);
        },
        (err) => {
          setIsGettingLocation(false);
          if (err.code === err.PERMISSION_DENIED) {
            setGeoNotice(
              isAutoPrompt
                ? 'Choose your country, state, city & area below or allow location access.'
                : 'Location access denied. Select your country, state, city & street below.'
            );
          } else if (!isAutoPrompt) {
            setGeoNotice(
              'Could not detect location automatically. Select your country below.'
            );
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 9000,
          maximumAge: 60000,
        }
      );
    },
    [reverseGeocodeCoords]
  );

  useEffect(() => {
    if (!isLocationModalOpen) return;

    void loadCountries();
    setStep('country');
    setSearchTerm('');
    setShowMapPreview(false);

    if (customerLocation?.confirmed) {
      setSelectedAreaLabel(cleanLocationDisplayLabel(customerLocation.areaLabel));
      setFormattedAddress(cleanLocationDisplayLabel(customerLocation.formattedAddress));
      setPinPosition({ lat: customerLocation.lat, lng: customerLocation.lng });
      setCameraProps({
        center: { lat: customerLocation.lat, lng: customerLocation.lng },
        zoom:
          customerLocation.deliveryZone === 'international'
            ? 6
            : customerLocation.deliveryZone === 'nationwide'
            ? 10
            : 14,
      });
      setDeliveryZone(
        customerLocation.deliveryZone ||
          (customerLocation.outsideKarachi ? 'nationwide' : 'local')
      );
      setLocationSource(customerLocation.source);
      setHasConfirmedPinOrArea(true);
    } else if (!autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      detectCurrentLocation(true);
    }
  }, [isLocationModalOpen, customerLocation, detectCurrentLocation, loadCountries]);

  // Refocus list search input when advancing hierarchy step
  useEffect(() => {
    if (!isLocationModalOpen) return;
    const t = window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(t);
  }, [step, isLocationModalOpen]);

  const handleSelectCountry = async (country: CountryOption) => {
    setSelectedCountry(country);
    setSelectedState(null);
    setSelectedCity(null);
    setSelectedArea(null);
    setStreetDetail('');
    setSearchTerm('');
    setGeoNotice('');
    setStep('state');
    await loadStates(country.code);
  };

  const handleSelectState = async (state: StateOption) => {
    if (!selectedCountry) return;
    setSelectedState(state);
    setSelectedCity(null);
    setSelectedArea(null);
    setStreetDetail('');
    setSearchTerm('');
    setGeoNotice('');
    setStep('city');
    await loadCities(selectedCountry.code, state.code);
  };

  const handleSelectCity = async (city: CityOption) => {
    if (!selectedCountry || !selectedState) return;
    setSelectedCity(city);
    setSelectedArea(null);
    setStreetDetail('');
    setSearchTerm('');
    setGeoNotice('');

    const zone: LocationZone =
      selectedCountry.code !== 'PK'
        ? 'international'
        : city.isKarachi
        ? 'local'
        : 'nationwide';

    setDeliveryZone(zone);
    setPinPosition({ lat: city.lat, lng: city.lng });
    setCameraProps({
      center: { lat: city.lat, lng: city.lng },
      zoom: zone === 'local' ? 12 : zone === 'nationwide' ? 11 : 10,
    });
    const cleanCityLabel =
      selectedCountry.code === 'PK'
        ? city.name
        : `${city.name}, ${selectedCountry.name}`;
    setSelectedAreaLabel(cleanCityLabel);
    setFormattedAddress(
      selectedCountry.code === 'PK'
        ? `${city.name}, ${selectedState.name}, Pakistan`
        : `${city.name}, ${selectedState.name}, ${selectedCountry.name}`
    );
    setLocationSource('dropdown');
    setHasConfirmedPinOrArea(true);
    setStep('area');

    await loadAreas(selectedCountry.code, selectedState.code, city.name);
  };

  const handleSelectArea = (area: CityAreaOption | null) => {
    if (!selectedCountry || !selectedState || !selectedCity) return;

    const zone: LocationZone =
      selectedCountry.code !== 'PK'
        ? 'international'
        : selectedCity.isKarachi
        ? 'local'
        : 'nationwide';

    setSelectedArea(area);
    setDeliveryZone(zone);
    setLocationSource('dropdown');
    setHasConfirmedPinOrArea(true);
    setGeoNotice('');

    if (area) {
      setPinPosition({ lat: area.lat, lng: area.lng });
      setCameraProps({
        center: { lat: area.lat, lng: area.lng },
        zoom: 14,
      });

      const areaDisplay = selectedCity.isKarachi
        ? area.label
        : area.label.toLowerCase().includes(selectedCity.name.toLowerCase())
        ? area.label
        : `${area.label}, ${selectedCity.name}`;
      setSelectedAreaLabel(areaDisplay);
      setFormattedAddress(
        selectedCountry.code === 'PK'
          ? `${area.label}, ${selectedCity.name}, ${selectedState.name}`
          : `${area.label}, ${selectedCity.name}, ${selectedCountry.name}`
      );
    } else {
      setPinPosition({ lat: selectedCity.lat, lng: selectedCity.lng });
      setCameraProps({
        center: { lat: selectedCity.lat, lng: selectedCity.lng },
        zoom: 11,
      });
      const cityLabel =
        selectedCountry.code === 'PK'
          ? selectedCity.name
          : `${selectedCity.name}, ${selectedCountry.name}`;
      setSelectedAreaLabel(cityLabel);
      setFormattedAddress(
        selectedCountry.code === 'PK'
          ? `${selectedCity.name}, ${selectedState.name}, Pakistan`
          : `${selectedCity.name}, ${selectedState.name}, ${selectedCountry.name}`
      );
    }
  };

  const goBackOneStep = () => {
    setSearchTerm('');
    if (step === 'area') {
      setStep('city');
    } else if (step === 'city') {
      setStep('state');
    } else if (step === 'state') {
      setStep('country');
    }
  };

  const filteredCountries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q
    );
  }, [countries, searchTerm]);

  const filteredStates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return states;
    return states.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase() === q
    );
  }, [states, searchTerm]);

  const filteredCities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter((c) => c.name.toLowerCase().includes(q));
  }, [cities, searchTerm]);

  const filteredAreas = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.type.toLowerCase().includes(q)
    );
  }, [areas, searchTerm]);

  const handleCameraChanged = useCallback(
    (center: { lat: number; lng: number }, zoom: number) => {
      setCameraProps({ center, zoom });
    },
    []
  );

  const handlePinSelect = useCallback(
    (lat: number, lng: number) => {
      setGeoNotice('');
      void reverseGeocodeCoords(lat, lng, 'map-pin');
    },
    [reverseGeocodeCoords]
  );

  const handleConfirm = () => {
    const cleanArea = cleanLocationDisplayLabel(selectedAreaLabel);
    if (!hasConfirmedPinOrArea || !cleanArea) return;
    const trimmedStreet = streetDetail.trim();
    const baseFormatted =
      cleanLocationDisplayLabel(formattedAddress) ||
      (deliveryZone === 'local' ? `${cleanArea}, Karachi` : cleanArea);
    const fullAddress = trimmedStreet
      ? `${trimmedStreet}, ${baseFormatted}`
      : baseFormatted;

    confirmCustomerLocation({
      areaLabel: cleanArea,
      formattedAddress: fullAddress,
      lat: pinPosition.lat,
      lng: pinPosition.lng,
      deliveryZone,
      outsideKarachi: deliveryZone !== 'local',
      source: locationSource,
    });
  };

  const searchPlaceholder =
    step === 'country'
      ? 'Search country (Pakistan, UAE, Saudi Arabia, UK, USA...)'
      : step === 'state'
      ? `Search state / province in ${selectedCountry?.name || 'country'}...`
      : step === 'city'
      ? `Search city in ${selectedState?.name || 'state'}...`
      : `Search area, sector, block or street in ${selectedCity?.name || 'city'}...`;

  return (
    <AnimatePresence>
      {isLocationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Select Your Delivery Address"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (customerLocation?.confirmed) closeLocationModal();
            }}
            className="fixed inset-0 bg-[#071A1B]/55 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto w-full max-w-[470px] overflow-hidden rounded-3xl border border-gray-200/80 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl"
          >
            {/* Top Emerald Header Strip + Overlapping Brand Medallion */}
            <div className="relative h-12 sm:h-14 bg-emerald-luxury">
              {customerLocation?.confirmed && (
                <button
                  type="button"
                  onClick={closeLocationModal}
                  aria-label="Close location selector"
                  className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white dark:border-[#0D2728] bg-[#FAF9F6] shadow-md overflow-hidden p-1.5">
                <img
                  src="/assets/aistudio/bria-rmbg3-cutout_f3c87c5a.png"
                  alt="OZAAS"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>

            {/* Body */}
            <div className="px-4 pt-9 pb-4 sm:px-5 sm:pb-5">
              <div className="text-center">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                  Select Delivery Location
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-[#FAF9F6]/70">
                  Country → State / Province → City → Area &amp; Street
                </p>

                {/* Auto-Detect Current Location + Map Pin Toggle */}
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => detectCurrentLocation(false)}
                    disabled={isGettingLocation}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#0F3D3E]/30 dark:border-[#5EEAD4]/35 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 py-1 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] shadow-xs transition hover:border-[#0F3D3E] dark:hover:border-[#5EEAD4] disabled:opacity-80"
                  >
                    {isGettingLocation ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E05A36]" />
                        <span>Detecting...</span>
                      </>
                    ) : (
                      <>
                        <LocateFixed className="h-3.5 w-3.5 text-[#E05A36] dark:text-[#F59E0B]" />
                        <span>Use Current Location</span>
                      </>
                    )}
                  </button>

                  {HAS_MAPS_KEY && (
                    <button
                      type="button"
                      onClick={() => setShowMapPreview((prev) => !prev)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                        showMapPreview
                          ? 'border-[#E05A36] bg-[#E05A36]/10 text-[#E05A36] dark:text-[#F59E0B]'
                          : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-[#112425] dark:text-[#FAF9F6]/85 hover:border-[#0F3D3E]/40'
                      }`}
                    >
                      <MapIcon className="h-3.5 w-3.5" />
                      <span>{showMapPreview ? 'Hide Map Pin' : 'Map Pin'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Breadcrumb Hierarchy Navigator */}
              <div className="mt-3.5 flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 py-2 text-[11px]">
                {step !== 'country' && (
                  <button
                    type="button"
                    onClick={goBackOneStep}
                    aria-label="Go back"
                    className="mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-[#0D2728] border border-gray-200 dark:border-white/15 text-[#0F3D3E] dark:text-[#5EEAD4] hover:border-[#0F3D3E]/40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setStep('country');
                  }}
                  className={`shrink-0 font-semibold transition ${
                    step === 'country'
                      ? 'text-[#E05A36] dark:text-[#F59E0B]'
                      : 'text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline'
                  }`}
                >
                  Countries
                </button>

                {selectedCountry && (
                  <>
                    <ChevronRight className="h-3 w-3 shrink-0 text-gray-400" />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setStep('state');
                      }}
                      className={`shrink-0 truncate max-w-[110px] font-semibold transition ${
                        step === 'state'
                          ? 'text-[#E05A36] dark:text-[#F59E0B]'
                          : 'text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline'
                      }`}
                    >
                      {selectedCountry.name}
                    </button>
                  </>
                )}

                {selectedState && (
                  <>
                    <ChevronRight className="h-3 w-3 shrink-0 text-gray-400" />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setStep('city');
                      }}
                      className={`shrink-0 truncate max-w-[115px] font-semibold transition ${
                        step === 'city'
                          ? 'text-[#E05A36] dark:text-[#F59E0B]'
                          : 'text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline'
                      }`}
                    >
                      {selectedState.name}
                    </button>
                  </>
                )}

                {selectedCity && (
                  <>
                    <ChevronRight className="h-3 w-3 shrink-0 text-gray-400" />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setStep('area');
                      }}
                      className={`shrink-0 truncate max-w-[110px] font-semibold transition ${
                        step === 'area'
                          ? 'text-[#E05A36] dark:text-[#F59E0B]'
                          : 'text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline'
                      }`}
                    >
                      {selectedCity.name}
                    </button>
                  </>
                )}
              </div>

              {/* Search Input for Active Step */}
              <div className="mt-2.5 relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full min-h-[40px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] pr-8 pl-9 text-xs sm:text-sm text-[#112425] dark:text-[#FAF9F6] placeholder:text-gray-400 focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="Clear filter"
                    className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-gray-200/60 dark:hover:bg-white/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Drill-Down Interactive List */}
              <div className="mt-2.5 overflow-hidden rounded-2xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B]">
                {isLoadingList ? (
                  <div className="flex h-52 items-center justify-center gap-2 text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                    <Loader2 className="h-4 w-4 animate-spin text-[#E05A36]" />
                    <span>Loading locations...</span>
                  </div>
                ) : (
                  <ul
                    role="listbox"
                    className="h-52 overflow-y-auto divide-y divide-gray-200/70 dark:divide-white/10"
                  >
                    {step === 'country' &&
                      (filteredCountries.length === 0 ? (
                        <li className="px-4 py-8 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                          No matching country found.
                        </li>
                      ) : (
                        filteredCountries.map((country) => {
                          const isSelected = selectedCountry?.code === country.code;
                          return (
                            <li key={country.code}>
                              <button
                                type="button"
                                onClick={() => void handleSelectCountry(country)}
                                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition ${
                                  isSelected
                                    ? 'bg-emerald-luxury text-white font-semibold'
                                    : 'text-[#112425] dark:text-[#FAF9F6] hover:bg-white dark:hover:bg-[#0D2728]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <span className="text-base leading-none shrink-0">
                                    {country.flag}
                                  </span>
                                  <span className="truncate">{country.name}</span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                              </button>
                            </li>
                          );
                        })
                      ))}

                    {step === 'state' &&
                      (filteredStates.length === 0 ? (
                        <li className="px-4 py-8 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                          No matching state or province found.
                        </li>
                      ) : (
                        filteredStates.map((st) => {
                          const isSelected = selectedState?.code === st.code;
                          return (
                            <li key={`${st.countryCode}-${st.code}`}>
                              <button
                                type="button"
                                onClick={() => void handleSelectState(st)}
                                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition ${
                                  isSelected
                                    ? 'bg-emerald-luxury text-white font-semibold'
                                    : 'text-[#112425] dark:text-[#FAF9F6] hover:bg-white dark:hover:bg-[#0D2728]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                                  <span className="truncate">{st.name}</span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                              </button>
                            </li>
                          );
                        })
                      ))}

                    {step === 'city' &&
                      (filteredCities.length === 0 ? (
                        <li className="px-4 py-8 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                          No matching city found.
                        </li>
                      ) : (
                        filteredCities.map((ct) => {
                          const isSelected = selectedCity?.name === ct.name;
                          return (
                            <li key={`${ct.stateCode}-${ct.name}`}>
                              <button
                                type="button"
                                onClick={() => void handleSelectCity(ct)}
                                className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition ${
                                  isSelected
                                    ? 'bg-emerald-luxury text-white font-semibold'
                                    : 'text-[#112425] dark:text-[#FAF9F6] hover:bg-white dark:hover:bg-[#0D2728]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E05A36]" />
                                  <span className="truncate">{ct.name}</span>
                                </span>
                                <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
                              </button>
                            </li>
                          );
                        })
                      ))}

                    {step === 'area' && selectedCity && (
                      <>
                        <li>
                          <button
                            type="button"
                            onClick={() => handleSelectArea(null)}
                            className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                              !selectedArea && hasConfirmedPinOrArea
                                ? 'bg-emerald-luxury text-white'
                                : 'bg-white/60 dark:bg-[#0D2728]/70 text-[#0F3D3E] dark:text-[#5EEAD4] hover:bg-white dark:hover:bg-[#0D2728]'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Globe className="h-3.5 w-3.5 shrink-0" />
                              <span>Select City: {selectedCity.name}</span>
                            </span>
                            {!selectedArea && hasConfirmedPinOrArea && (
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            )}
                          </button>
                        </li>
                        {filteredAreas.length === 0 ? (
                          <li className="px-4 py-6 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                            No matching area listed — use the street/address box below to enter your exact street.
                          </li>
                        ) : (
                          filteredAreas.map((area) => {
                            const isSelected = selectedArea?.id === area.id;
                            return (
                              <li key={area.id}>
                                <button
                                  type="button"
                                  onClick={() => handleSelectArea(area)}
                                  className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-medium transition ${
                                    isSelected
                                      ? 'bg-emerald-luxury text-white font-semibold'
                                      : 'text-[#112425] dark:text-[#FAF9F6] hover:bg-white dark:hover:bg-[#0D2728]'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <Navigation className="h-3.5 w-3.5 shrink-0 text-[#E05A36]" />
                                    <span className="truncate">{area.label}</span>
                                  </span>
                                  <span className="flex items-center gap-1.5 shrink-0">
                                    <span
                                      className={`text-[10px] ${
                                        isSelected
                                          ? 'text-white/85'
                                          : 'text-gray-400 dark:text-[#FAF9F6]/50'
                                      }`}
                                    >
                                      {area.type}
                                    </span>
                                    {isSelected && (
                                      <Check className="h-3.5 w-3.5 shrink-0" />
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })
                        )}
                      </>
                    )}
                  </ul>
                )}
              </div>

              {/* Optional Exact Street / House / Plot refinement once a city is picked */}
              {(step === 'area' || selectedAreaLabel) && (
                <div className="mt-2.5">
                  <label
                    htmlFor="location-street-detail"
                    className="block text-[11px] font-semibold text-gray-600 dark:text-[#FAF9F6]/75 mb-1"
                  >
                    Street / House / Plot No. (Optional)
                  </label>
                  <input
                    id="location-street-detail"
                    type="text"
                    value={streetDetail}
                    onChange={(e) => setStreetDetail(e.target.value)}
                    placeholder="e.g. Street 4, House 18-B, Near Jamia Masjid"
                    className="w-full min-h-[38px] rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 text-xs text-[#112425] dark:text-[#FAF9F6] placeholder:text-gray-400 focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              )}

              {/* Optional Interactive Map Pin Preview */}
              {HAS_MAPS_KEY && showMapPreview && (
                <div className="mt-2.5 overflow-hidden rounded-2xl border border-gray-200 dark:border-white/15 bg-[#EFECE4] dark:bg-[#071A1B]">
                  <div className="relative h-32 w-full">
                    <Suspense
                      fallback={
                        <div className="flex h-full w-full items-center justify-center text-xs text-gray-500">
                          Loading interactive map...
                        </div>
                      }
                    >
                      <LocationMapPreview
                        apiKey={GOOGLE_MAPS_API_KEY}
                        center={cameraProps.center}
                        zoom={cameraProps.zoom}
                        pinPosition={pinPosition}
                        selectedAreaLabel={selectedAreaLabel}
                        onCameraChanged={handleCameraChanged}
                        onPinSelect={handlePinSelect}
                      />
                    </Suspense>
                  </div>
                </div>
              )}

              {/* Current Confirmed Selection Summary */}
              {selectedAreaLabel && (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E05A36]" />
                    <span className="truncate font-semibold text-[#112425] dark:text-[#FAF9F6]">
                      {selectedAreaLabel}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                    {formattedAddress && formattedAddress !== selectedAreaLabel
                      ? formattedAddress.split(',').slice(-1)[0].trim()
                      : ''}
                  </span>
                </div>
              )}

              {geoNotice && (
                <p className="mt-2 text-center text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  {geoNotice}
                </p>
              )}

              <button
                type="button"
                disabled={!hasConfirmedPinOrArea || !selectedAreaLabel}
                onClick={handleConfirm}
                className={`mt-3 min-h-[44px] w-full rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition ${
                  hasConfirmedPinOrArea && selectedAreaLabel
                    ? 'bg-emerald-luxury hover:opacity-95 active:scale-[0.99]'
                    : 'bg-gray-300 dark:bg-white/15 text-gray-500 dark:text-white/40 cursor-not-allowed'
                }`}
              >
                Confirm Location
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
