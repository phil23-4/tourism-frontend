import { useState } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import MainMarker from './components/MainMarker';
import HighlightMarkers from './components/HighlightMarkers';
import SpotPopup from './components/SpotPopup';
import MapLegend from './components/MapLegend';
import MapError from './components/MapError';

const mapProps = {
  style: { width: '100%', height: 400 },
  mapStyle: 'mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2',
  mapboxAccessToken: process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN,
  attributionControl: true,
  reuseMaps: true,
};

export default function AttractionMap({
  attraction,
  selectedSpot,
  onSpotSelect,
}) {
  const [mapError, setMapError] = useState(false);
  const [viewState, setViewState] = useState({
    longitude: attraction.location.coordinates[1],
    latitude: attraction.location.coordinates[0],
    zoom: 14,
  });

  const handleError = (e) => {
    console.error('Map error:', e);
    setMapError(true);
  };

  return (
    <div className="relative">
      {!mapError ? (
        <Map
          {...viewState}
          {...mapProps}
          onMove={(evt) => setViewState(evt.viewState)}
          onError={handleError}
        >
          <MainMarker attraction={attraction} />
          <HighlightMarkers
            spots={attraction.highlightSpots}
            onSelect={onSpotSelect}
          />
          {selectedSpot && <SpotPopup spot={selectedSpot} />}
          <MapLegend />
        </Map>
      ) : (
        <MapError />
      )}
    </div>
  );
}
