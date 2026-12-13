import { Marker } from 'react-map-gl/mapbox';
import { MapPinIcon } from '@heroicons/react/24/solid';

export default function HighlightMarkers({ spots, onSelect }) {
  return spots.map((spot, index) => (
    <Marker
      key={`highlight-${index}`}
      longitude={spot.coordinates[0]}
      latitude={spot.coordinates[1]}
    >
      <div
        className="cursor-pointer transition-transform hover:scale-110"
        onClick={() => onSelect(spot)}
      >
        <MapPinIcon className="h-8 w-8 text-yellow-500" />
      </div>
    </Marker>
  ));
}
