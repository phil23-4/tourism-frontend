import { Marker } from 'react-map-gl/mapbox';
import { LocationMarkerIcon } from '@heroicons/react/solid';

export default function MainMarker({ attraction }) {
  return (
    <Marker
      longitude={attraction.location.coordinates[1]}
      latitude={attraction.location.coordinates[0]}
    >
      <div className="cursor-pointer">
        <LocationMarkerIcon className="h-8 w-8 text-red-500" />
        <div className="absolute bottom-full mb-2 w-32 p-2 bg-white rounded-lg shadow-lg text-center">
          <p className="text-sm font-semibold text-gray-900">
            {attraction.attractionName}
          </p>
        </div>
      </div>
    </Marker>
  );
}
