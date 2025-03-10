import { Marker } from 'react-map-gl/mapbox';
import { LocationMarkerIcon } from '@heroicons/react/solid';

export default function HighlightMarkers({ spots, onSelect }) {
  return spots.map((spot, index) => (
    <Marker
      key={`highlight-${index}`}
      longitude={spot.coordinates[1]}
      latitude={spot.coordinates[0]}
    >
      <div
        className="cursor-pointer transition-transform hover:scale-110"
        onClick={() => onSelect(spot)}
      >
        <LocationMarkerIcon className="h-8 w-8 text-yellow-500" />
      </div>
    </Marker>
  ));
}
