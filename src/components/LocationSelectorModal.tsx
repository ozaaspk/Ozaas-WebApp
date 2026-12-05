import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AdvancedMarker,
  APILoadingStatus,
  Map as GoogleMap,
  MapCameraChangedEvent,
  MapCameraProps,
  MapMouseEvent,
  Pin,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Check,
  ChevronDown,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  detectDeliveryZoneFromCoords,
  findNearestKarachiNeighborhood,
  isWithinKarachiBounds,
  KARACHI_HUB_COORDINATES,
  KARACHI_NEIGHBORHOODS,
  KarachiNeighborhood,
  LocationZone,
} from '../data/karachiAreas';

const HAS_MAPS_KEY = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim());

const DEFAULT_CAMERA: MapCameraProps = {
  center: {
    lat: KARACHI_HUB_COORDINATES.lat,
    lng: KARACHI_HUB_COORDINATES.lng,
  },
  zoom: 12,
};

interface InteractiveKarachiMapProps {
  cameraProps: MapCameraProps;
  pinPosition: google.maps.LatLngLiteral;
  selectedAreaLabel: string;
  onCameraChanged: (ev: MapCameraChangedEvent) => void;
  onMapClick: (ev: MapMouseEvent) => void;
  onMarkerDragEnd: (ev: google.maps.MapMouseEvent) => void;
}

const InteractiveKarachiMap: React.FC<InteractiveKarachiMapProps> = ({
  cameraProps,
  pinPosition,
  selectedAreaLabel,
  onCameraChanged,
  onMapClick,
  onMarkerDragEnd,
}) => {
  const apiStatus = useApiLoadingStatus();

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
        <MapPin className="h-6 w-6 text-[#E05A36]" />
        <p className="mt-1.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
          {selectedAreaLabel || 'Pakistan & Worldwide Delivery'}
        </p>
        <p className="mt-0.5 text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
          Use Current Location or select your city / country from the list above.
        </p>
      </div>
    );
  }

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      center={cameraProps.center}
      zoom={cameraProps.zoom}
      onCameraChanged={onCameraChanged}
      onClick={onMapClick}
      gestureHandling="greedy"
      streetViewControl={false}
      mapTypeControl={false}
      fullscreenControl={false}
      style={{ width: '100%', height: '100%' }}
    >
      <AdvancedMarker
        position={pinPosition}
        draggable
        onDragEnd={onMarkerDragEnd}
        title={selectedAreaLabel || 'Your Delivery Location'}
      >
        <Pin
          background="#E05A36"
          borderColor="#0F3D3E"
          glyphColor="#FFFFFF"
        />
      </AdvancedMarker>
    </GoogleMap>
  );
};

export const LocationSelectorModal: React.FC = () => {
  const {
    customerLocation,
    isLocationModalOpen,
    closeLocationModal,
    confirmCustomerLocation,
  } = useStore();

  const [selectedAreaLabel, setSelectedAreaLabel] = useState<string>(
    customerLocation?.areaLabel || ''
  );
  const [formattedAddress, setFormattedAddress] = useState<string>(
    customerLocation?.formattedAddress || ''
  );
  const [pinPosition, setPinPosition] = useState<google.maps.LatLngLiteral>({
    lat: customerLocation?.lat ?? KARACHI_HUB_COORDINATES.lat,
    lng: customerLocation?.lng ?? KARACHI_HUB_COORDINATES.lng,
  });
  const [deliveryZone, setDeliveryZone] = useState<LocationZone>(
    customerLocation?.deliveryZone || 'local'
  );
  const [outsideKarachi, setOutsideKarachi] = useState<boolean>(
    Boolean(customerLocation?.outsideKarachi)
  );
  const [locationSource, setLocationSource] = useState<
    'gps' | 'dropdown' | 'map-pin'
  >(customerLocation?.source || 'dropdown');

  const [cameraProps, setCameraProps] = useState<MapCameraProps>(() =>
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

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [areaSearch, setAreaSearch] = useState('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [geoNotice, setGeoNotice] = useState('');
  const [hasConfirmedPinOrArea, setHasConfirmedPinOrArea] = useState<boolean>(
    Boolean(customerLocation?.confirmed)
  );

  const autoTriggeredRef = useRef(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const reverseGeocodeIdRef = useRef(0);

  const filteredAreas = useMemo(() => {
    const q = areaSearch.trim().toLowerCase();
    if (!q) return KARACHI_NEIGHBORHOODS;
    return KARACHI_NEIGHBORHOODS.filter((area) =>
      area.label.toLowerCase().includes(q)
    );
  }, [areaSearch]);

  const reverseGeocodeCoords = useCallback(
    async (
      lat: number,
      lng: number,
      source: 'gps' | 'map-pin'
    ) => {
      const reqId = ++reverseGeocodeIdRef.current;
      const inferredZone = detectDeliveryZoneFromCoords(lat, lng);
      setPinPosition({ lat, lng });
      setCameraProps({
        center: { lat, lng },
        zoom: inferredZone === 'international' ? 6 : inferredZone === 'nationwide' ? 11 : 15,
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
          outsideKarachi?: boolean;
          quotaExceeded?: boolean;
        };

        if (reqId !== reverseGeocodeIdRef.current) return;

        if (data.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }

        if (data.areaLabel) {
          setSelectedAreaLabel(data.areaLabel);
        }
        if (data.formattedAddress) {
          setFormattedAddress(data.formattedAddress);
        }
        const resolvedZone = data.deliveryZone || inferredZone;
        setDeliveryZone(resolvedZone);
        setOutsideKarachi(
          typeof data.outsideKarachi === 'boolean'
            ? data.outsideKarachi
            : resolvedZone !== 'local'
        );
      } catch {
        if (reqId !== reverseGeocodeIdRef.current) return;
        const inBounds = isWithinKarachiBounds(lat, lng);
        const nearest = findNearestKarachiNeighborhood(lat, lng);
        const fallbackZone = nearest.zone || inferredZone;
        setDeliveryZone(fallbackZone);
        setOutsideKarachi(!inBounds);
        setSelectedAreaLabel(nearest.label);
        setFormattedAddress(
          inBounds ? `${nearest.label}, Karachi` : nearest.label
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
            'Geolocation is not supported in this browser. Please select your city or country below.'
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
                ? 'Select your city, country, or neighborhood below, or pin your location on the map.'
                : 'Location access denied. Please choose your city, area, or country from the list or tap the map.'
            );
          } else if (!isAutoPrompt) {
            setGeoNotice(
              'Could not detect GPS location. Please choose your city or country below or tap the map.'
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

  // Sync local modal state when opened & auto-trigger location request on first visit
  useEffect(() => {
    if (!isLocationModalOpen) {
      setIsDropdownOpen(false);
      return;
    }

    if (customerLocation?.confirmed) {
      setSelectedAreaLabel(customerLocation.areaLabel);
      setFormattedAddress(customerLocation.formattedAddress || '');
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
      setOutsideKarachi(Boolean(customerLocation.outsideKarachi));
      setLocationSource(customerLocation.source);
      setHasConfirmedPinOrArea(true);
    } else if (!autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      detectCurrentLocation(true);
    }
  }, [isLocationModalOpen, customerLocation, detectCurrentLocation]);

  // Close dropdown when clicking outside dropdown container
  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isDropdownOpen]);

  const handleSelectNeighborhood = (area: KarachiNeighborhood) => {
    const zone: LocationZone = area.zone || (area.outsideKarachi ? 'nationwide' : 'local');
    setSelectedAreaLabel(area.label);
    setFormattedAddress(
      zone === 'local' ? `${area.label}, Karachi, Pakistan` : area.label
    );
    setPinPosition({ lat: area.lat, lng: area.lng });
    setCameraProps({
      center: { lat: area.lat, lng: area.lng },
      zoom: zone === 'international' ? 6 : zone === 'nationwide' ? 10 : 14,
    });
    setDeliveryZone(zone);
    setOutsideKarachi(zone !== 'local');
    setLocationSource('dropdown');
    setHasConfirmedPinOrArea(true);
    setGeoNotice('');
    setIsDropdownOpen(false);
    setAreaSearch('');
  };

  const handleCameraChanged = useCallback((ev: MapCameraChangedEvent) => {
    setCameraProps(ev.detail);
  }, []);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;
      setGeoNotice('');
      void reverseGeocodeCoords(latLng.lat, latLng.lng, 'map-pin');
    },
    [reverseGeocodeCoords]
  );

  const handleMarkerDragEnd = useCallback(
    (ev: google.maps.MapMouseEvent) => {
      if (!ev.latLng) return;
      const lat = ev.latLng.lat();
      const lng = ev.latLng.lng();
      setGeoNotice('');
      void reverseGeocodeCoords(lat, lng, 'map-pin');
    },
    [reverseGeocodeCoords]
  );

  const handleConfirm = () => {
    if (!hasConfirmedPinOrArea || !selectedAreaLabel) return;
    confirmCustomerLocation({
      areaLabel: selectedAreaLabel,
      formattedAddress:
        formattedAddress ||
        (deliveryZone === 'local'
          ? `${selectedAreaLabel}, Karachi, Pakistan`
          : selectedAreaLabel),
      lat: pinPosition.lat,
      lng: pinPosition.lng,
      deliveryZone,
      outsideKarachi: deliveryZone !== 'local',
      source: locationSource,
    });
  };

  return (
    <AnimatePresence>
      {isLocationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Select Your Order Type and Delivery Location"
        >
          {/* Blurred backdrop showing storefront behind */}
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
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto w-full max-w-[430px] overflow-visible rounded-3xl border border-gray-200/80 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl"
          >
            {/* Top Emerald Header Strip + Overlapping Brand Medallion */}
            <div className="relative h-12 sm:h-14 rounded-t-3xl bg-emerald-luxury">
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
                  Select Your Order Type
                </h2>

                {/* Active Order Type Pill ("Delivery") */}
                <div className="mt-2 flex justify-center">
                  <span className="inline-flex min-h-[34px] items-center justify-center rounded-xl bg-emerald-luxury px-5 py-1 text-xs font-bold tracking-wide text-white shadow-sm">
                    Delivery
                  </span>
                </div>

                <p className="mt-2 text-xs font-medium text-gray-500 dark:text-[#FAF9F6]/70">
                  Please select your location
                </p>

                {/* Auto-Detect Location Pill ("Getting location..." / "Use Current Location") */}
                <div className="mt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => detectCurrentLocation(false)}
                    disabled={isGettingLocation}
                    className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-[#0F3D3E]/30 dark:border-[#5EEAD4]/35 bg-[#FAF9F6] dark:bg-[#071A1B] px-4 py-1 text-xs font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] shadow-xs transition hover:border-[#0F3D3E] dark:hover:border-[#5EEAD4] disabled:opacity-80"
                  >
                    {isGettingLocation ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E05A36]" />
                        <span>Getting location...</span>
                      </>
                    ) : (
                      <>
                        <LocateFixed className="h-3.5 w-3.5 text-[#E05A36] dark:text-[#F59E0B]" />
                    <span>Use Current Location</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Searchable Pakistan & Worldwide Destination Dropdown */}
          <div className="mt-3 relative" ref={dropdownRef}>
            <label className="block text-[11px] font-semibold text-gray-600 dark:text-[#FAF9F6]/75 mb-1">
              City, Country, or Delivery Area
            </label>

            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              aria-haspopup="listbox"
              className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-left text-xs sm:text-sm font-medium text-[#112425] dark:text-[#FAF9F6] transition hover:border-[#0F3D3E]/45 focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
            >
              <span className="truncate">
                {selectedAreaLabel || 'Select your city, area, or country'}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${
                  isDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Scrollable Pakistan & Worldwide Destinations Dropdown Menu */}
            <AnimatePresence>
              {isDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 right-0 top-full mt-1.5 z-30 overflow-hidden rounded-2xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0B2021] shadow-2xl"
                >
                  <div className="border-b border-gray-100 dark:border-white/10 p-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={areaSearch}
                        onChange={(e) => setAreaSearch(e.target.value)}
                        placeholder="Search city or country (Lahore, Islamabad, Dubai, UK, Clifton)..."
                        autoFocus
                        className="w-full min-h-[36px] rounded-lg border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] pr-3 pl-8 text-xs text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] focus:outline-none"
                      />
                    </div>
                  </div>

                  <ul
                    role="listbox"
                    className="max-h-48 overflow-y-auto py-1 divide-y divide-gray-50 dark:divide-white/5"
                  >
                    {filteredAreas.length === 0 ? (
                      <li className="px-3.5 py-3 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                        No matching city or country found. Pin any location directly on the map below!
                      </li>
                    ) : (
                      filteredAreas.map((area) => {
                        const isSelected = selectedAreaLabel === area.label;
                        return (
                          <li key={area.id}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => handleSelectNeighborhood(area)}
                              className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium transition ${
                                isSelected
                                  ? 'bg-emerald-luxury text-white font-semibold'
                                  : 'text-[#112425] dark:text-[#FAF9F6]/90 hover:bg-gray-100 dark:hover:bg-white/10'
                              }`}
                            >
                              <span>{area.label}</span>
                              {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Google Map Pin Picker */}
          <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200 dark:border-white/15 bg-[#EFECE4] dark:bg-[#071A1B]">
            <div className="relative h-36 sm:h-40 w-full">
              {HAS_MAPS_KEY ? (
                <InteractiveKarachiMap
                  cameraProps={cameraProps}
                  pinPosition={pinPosition}
                  selectedAreaLabel={selectedAreaLabel}
                  onCameraChanged={handleCameraChanged}
                  onMapClick={handleMapClick}
                  onMarkerDragEnd={handleMarkerDragEnd}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                  <MapPin className="h-6 w-6 text-[#E05A36]" />
                  <p className="mt-1.5 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
                    {selectedAreaLabel || 'All-Pakistan & Worldwide Shipping'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                    Use Current Location or select your city / country from the dropdown above.
                  </p>
                </div>
              )}

              <span className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-white/90 dark:bg-[#071A1B]/90 px-2 py-1 text-[10px] font-medium text-[#112425] dark:text-[#FAF9F6] shadow-sm border border-gray-200/70 dark:border-white/10">
                Tap map or drag pin to adjust location
              </span>
            </div>

            {formattedAddress && (
              <div className="flex items-center justify-between gap-2 border-t border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] px-3 py-1.5 text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E05A36]" />
                  <span className="truncate font-medium text-gray-700 dark:text-[#FAF9F6]/85">
                    {formattedAddress}
                  </span>
                </div>
                <span className="shrink-0 font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  {deliveryZone === 'international'
                    ? 'Worldwide'
                    : deliveryZone === 'nationwide'
                    ? 'Pakistan COD'
                    : 'Express COD'}
                </span>
              </div>
            )}
          </div>

              {geoNotice && (
                <p className="mt-2 text-center text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  {geoNotice}
                </p>
              )}

              {/* Primary "Select" Confirmation Button */}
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
                Select
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
