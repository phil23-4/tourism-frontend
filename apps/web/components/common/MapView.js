import { useRef, useState } from 'react';
import Map, {
  AttributionControl,
  FullscreenControl,
  GeolocateControl,
  NavigationControl,
  ScaleControl,
} from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { ArrowPathIcon } from '@heroicons/react/24/outline';

const MAP_STYLES = [
  { id: 'light', label: 'Map', uri: 'mapbox://styles/mapbox/light-v11' },
  {
    id: 'satellite',
    label: 'Satellite',
    uri: 'mapbox://styles/mapbox/satellite-streets-v12',
  },
];

const FIT_PADDING = 48;

// Shared interactive map shell: consistent controls, styling and reset
// behaviour for every Mapbox map in the app. Loaded through next/dynamic
// (ssr: false) by its callers so mapbox-gl stays out of the initial bundle.
export default function MapView({
  token,
  initialViewState,
  bounds,
  onError,
  children,
  height = 400,
  className = '',
}) {
  const mapRef = useRef(null);
  const [styleId, setStyleId] = useState(MAP_STYLES[0].id);
  const activeStyle =
    MAP_STYLES.find((style) => style.id === styleId) || MAP_STYLES[0];

  const resetView = () => {
    const map = mapRef.current?.getMap();
    if (!map) return;

    if (bounds) {
      map.fitBounds(bounds, { padding: FIT_PADDING, duration: 600 });
      return;
    }

    if (initialViewState) {
      map.flyTo({
        center: [initialViewState.longitude, initialViewState.latitude],
        zoom: initialViewState.zoom ?? 12,
        bearing: 0,
        pitch: 0,
        duration: 600,
      });
    }
  };

  return (
    <div
      className={`relative isolate overflow-hidden rounded-2xl border border-[#ebe8e1] bg-[#efede6] ${className}`}
      style={{ height }}
    >
      <Map
        ref={mapRef}
        initialViewState={initialViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={activeStyle.uri}
        mapboxAccessToken={token}
        attributionControl={false}
        onError={onError}
        fitBounds={bounds || undefined}
        fitBoundsOptions={{ padding: FIT_PADDING }}
        minZoom={2}
        maxZoom={18}
        maxPitch={60}
        reuseMaps
      >
        {children}
        <NavigationControl position="top-right" visualizePitch />
        <GeolocateControl position="top-right" />
        <FullscreenControl position="top-right" />
        <ScaleControl position="bottom-left" maxWidth={120} />
        <AttributionControl position="bottom-right" compact />
      </Map>

      <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5">
        <div
          role="group"
          aria-label="Map style"
          className="inline-flex rounded-full border border-[#ebe8e1] bg-white/95 p-1 shadow-sm backdrop-blur"
        >
          {MAP_STYLES.map((style) => {
            const active = style.id === activeStyle.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setStyleId(style.id)}
                aria-pressed={active}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  active
                    ? 'bg-ink text-white'
                    : 'text-ink-soft hover:bg-[#f5f3ee] hover:text-ink'
                }`}
              >
                {style.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={resetView}
          aria-label="Reset map view"
          title="Reset map view"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ebe8e1] bg-white/95 text-ink shadow-sm backdrop-blur transition hover:bg-[#f5f3ee] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <ArrowPathIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
