import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import { LocationMarkerIcon } from '@heroicons/react/solid';
import CustomMarker from '../CustomMarker';
import 'mapbox-gl/dist/mapbox-gl.css';

export default function AttractionMap({
  attraction,
  viewState,
  onViewStateChange,
  selectedSpot,
  onSpotSelect,
  onSpotClose,
}) {
  return (
    <div className="relative">
      <Map
        {...viewState}
        onMove={(evt) => onViewStateChange(evt.viewState)}
        style={{ width: '100%', height: 400 }}
        mapStyle="mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2"
        mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
        attributionControl={true}
        reuseMaps
      >
        {/* Main attraction marker */}
        <Marker
          longitude={attraction.location.coordinates[1]}
          latitude={attraction.location.coordinates[0]}
        >
          <CustomMarker type="main">
            <div className="absolute bottom-full mb-2 w-32 p-2 bg-white rounded-lg shadow-lg text-center">
              <p className="text-sm font-semibold text-gray-900">
                {attraction.attractionName}
              </p>
            </div>
          </CustomMarker>
        </Marker>

        {/* Highlight spots markers */}
        {attraction.highlightSpots.map((spot, index) => (
          <Marker
            key={index}
            longitude={spot.coordinates[1]}
            latitude={spot.coordinates[0]}
          >
            <CustomMarker type="highlight" onClick={() => onSpotSelect(spot)} />
          </Marker>
        ))}

        {/* Popup for highlight spots */}
        {selectedSpot && (
          <Popup
            longitude={selectedSpot.coordinates[1]}
            latitude={selectedSpot.coordinates[0]}
            anchor="bottom"
            onClose={onSpotClose}
            closeOnClick={false}
            offset={25}
          >
            <div className="p-2 max-w-xs">
              <h4 className="font-semibold text-gray-900">
                {selectedSpot.name}
              </h4>
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                {selectedSpot.description}
              </p>
              <button
                onClick={() => {
                  const element = document.getElementById(
                    `highlight-${selectedSpot.id}`
                  );
                  if (element) element.scrollIntoView({ behavior: 'smooth' });
                }}
                className="mt-2 text-xs text-yellow-600 hover:text-yellow-700 font-semibold"
              >
                Read More
              </button>
            </div>
          </Popup>
        )}

        {/* Map legend */}
        <div className="absolute bottom-4 right-4 bg-white/90 p-2 rounded-lg shadow">
          <div className="flex items-center space-x-2">
            <LocationMarkerIcon className="h-5 w-5 text-green-500" />
            <span className="text-xs text-gray-700">Main Attraction</span>
          </div>
          <div className="flex items-center space-x-2 mt-1">
            <LocationMarkerIcon className="h-5 w-5 text-yellow-500" />
            <span className="text-xs text-gray-700">Highlight Spots</span>
          </div>
        </div>
      </Map>
    </div>
  );
}
