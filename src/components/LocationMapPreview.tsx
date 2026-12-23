import React from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  Map as GoogleMap,
  MapCameraChangedEvent,
  MapCameraProps,
  MapMouseEvent,
  Pin,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import { MapPin } from 'lucide-react';

export interface LocationMapPreviewProps {
  apiKey: string;
  center: { lat: number; lng: number };
  zoom: number;
  pinPosition: { lat: number; lng: number };
  selectedAreaLabel: string;
  onCameraChanged: (center: { lat: number; lng: number }, zoom: number) => void;
  onPinSelect: (lat: number, lng: number) => void;
}

const InnerMap: React.FC<Omit<LocationMapPreviewProps, 'apiKey'>> = ({
  center,
  zoom,
  pinPosition,
  selectedAreaLabel,
  onCameraChanged,
  onPinSelect,
}) => {
  const apiStatus = useApiLoadingStatus();

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
        <MapPin className="h-5 w-5 text-[#E05A36]" />
        <p className="mt-1 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6]">
          {selectedAreaLabel || 'Select your location'}
        </p>
      </div>
    );
  }

  const cameraProps: MapCameraProps = { center, zoom };

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      center={cameraProps.center}
      zoom={cameraProps.zoom}
      onCameraChanged={(ev: MapCameraChangedEvent) => {
        onCameraChanged(ev.detail.center, ev.detail.zoom);
      }}
      onClick={(ev: MapMouseEvent) => {
        const latLng = ev.detail.latLng;
        if (latLng) onPinSelect(latLng.lat, latLng.lng);
      }}
      gestureHandling="greedy"
      streetViewControl={false}
      mapTypeControl={false}
      fullscreenControl={false}
      style={{ width: '100%', height: '100%' }}
    >
      <AdvancedMarker
        position={pinPosition}
        draggable
        onDragEnd={(ev) => {
          if (!ev.latLng) return;
          onPinSelect(ev.latLng.lat(), ev.latLng.lng());
        }}
        title={selectedAreaLabel || 'Delivery Location'}
      >
        <Pin background="#E05A36" borderColor="#0F3D3E" glyphColor="#FFFFFF" />
      </AdvancedMarker>
    </GoogleMap>
  );
};

export const LocationMapPreview: React.FC<LocationMapPreviewProps> = ({
  apiKey,
  ...rest
}) => {
  return (
    <APIProvider
      apiKey={apiKey}
      language="en"
      region="PK"
      libraries={['marker']}
    >
      <InnerMap {...rest} />
    </APIProvider>
  );
};
