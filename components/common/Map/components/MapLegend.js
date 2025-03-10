import { LocationMarkerIcon } from '@heroicons/react/solid';

export default function MapLegend() {
  return (
    <div className="absolute bottom-4 right-4 bg-white/90 p-2 rounded-lg shadow">
      <div className="flex items-center space-x-2">
        <LocationMarkerIcon className="h-5 w-5 text-red-500" />
        <span className="text-xs text-gray-700">Main Attraction</span>
      </div>
      <div className="flex items-center space-x-2 mt-1">
        <LocationMarkerIcon className="h-5 w-5 text-yellow-500" />
        <span className="text-xs text-gray-700">Highlight Spots</span>
      </div>
    </div>
  );
}
