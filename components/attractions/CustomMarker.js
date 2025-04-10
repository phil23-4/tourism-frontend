import { LocationMarkerIcon } from '@heroicons/react/solid';

export default function CustomMarker({ type = 'main', onClick, children }) {
  return (
    <div
      onClick={onClick}
      className={`cursor-pointer transition-transform hover:scale-110 ${
        type === 'main' ? 'text-green-500' : 'text-yellow-500'
      }`}
    >
      <LocationMarkerIcon className="h-8 w-8" />
      {children}
    </div>
  );
}
