import { Popup } from 'react-map-gl/mapbox';

export default function SpotPopup({ spot, onClose }) {
  return (
    <Popup
      longitude={spot.coordinates[1]}
      latitude={spot.coordinates[0]}
      anchor="bottom"
      onClose={onClose}
      closeOnClick={false}
      offset={25}
    >
      <div className="p-2 max-w-xs">
        <h4 className="font-semibold text-gray-900">{spot.name}</h4>
        <p className="text-sm text-gray-600 mt-1 line-clamp-2">
          {spot.description}
        </p>
        <button
          onClick={() => {
            const element = document.getElementById(`highlight-${spot.id}`);
            if (element) element.scrollIntoView({ behavior: 'smooth' });
          }}
          className="mt-2 text-xs text-yellow-600 hover:text-yellow-700 font-semibold"
        >
          Read More
        </button>
      </div>
    </Popup>
  );
}
