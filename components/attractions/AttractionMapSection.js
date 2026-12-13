import { useState } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';

// Loaded with next/dynamic (ssr: false) so mapbox-gl stays out of the page's
// initial bundle. See components/attractions/AttractionDetails.js.
export default function AttractionMapSection({ attraction, bounds }) {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [failed, setFailed] = useState(false);
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  const coordinates = attraction?.location?.coordinates;
  const center =
    (attraction?.highlightSpots || []).find((spot) =>
      Array.isArray(spot.coordinates)
    )?.coordinates || coordinates;
  const address = attraction?.location?.address;
  const mapsHref = coordinates
    ? `https://www.google.com/maps/search/?api=1&query=${coordinates[1]},${coordinates[0]}`
    : address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : null;

  if (!token || failed || !center) {
    return (
      <div className="mt-6 rounded-2xl border border-neutral-800 bg-neutral-900 p-6">
        <h3 className="text-base font-semibold text-gray-100">Location</h3>
        <p className="mt-2 text-sm text-gray-400">
          {address || attraction?.destination?.name || 'Zimbabwe'}
        </p>
        {mapsHref ? (
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-4 py-2 text-sm font-medium text-black hover:bg-yellow-300"
          >
            Open in Google Maps
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <p className="mt-2 text-sm text-gray-500">
            A map is not available for this location yet.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-6">
                                    <Map
                                        initialViewState={{
                                            longitude: center[0],
                                            latitude: center[1],
                                            zoom: 12,
                                        }}
                                        style={{
                                            width: '100%',
                                            height: 400,
                                            borderRadius: '1rem',
                                        }}
                                        mapStyle="mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2"
                                        mapboxAccessToken={token}
                                        onError={() => setFailed(true)}
                                        fitBounds={bounds}
                                        fitBoundsOptions={{ padding: 20 }}
                                    >
                                        {(attraction.highlightSpots || []).filter((location) => location.coordinates).map((location, index) => (
                                            <Marker
                                                key={index}
                                                longitude={location.coordinates[0]}
                                                latitude={location.coordinates[1]}
                                                onClick={() => setSelectedLocation(location)}
                                            >
                                                <div className="bg-yellow-500 p-1 rounded-full cursor-pointer">
                                                    <svg
                                                        width="120"
                                                        height="120"
                                                        viewBox="0 0 120 120"
                                                        fill="none"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        className="w-6 h-6 text-black"
                                                    >
                                                        <path
                                                            fillRule="evenodd"
                                                            clipRule="evenodd"
                                                            d="M77.2181 19.6755C66.7721 13.5408 53.8011 13.4361 43.255 19.4025C32.7162 25.3647 26.2431 36.4549 26.25 48.433C26.25 48.4695 26.2507 48.506 26.252 48.5424C26.5616 57.1582 29.537 65.477 34.7824 72.369C40.8112 80.3074 48.238 87.1048 56.7071 92.4313L56.785 92.4788C57.7692 93.0606 58.8889 93.3921 60.042 93.44C60.2563 93.4489 60.471 93.4375 60.6831 93.4053C61.7078 93.2501 62.6928 92.9105 63.59 92.4054C63.6431 92.3753 63.6958 92.344 63.7472 92.3109C69.29 88.7687 74.3948 84.5959 78.957 79.8779C86.8502 71.7499 93.5096 60.9044 93.7492 49.0323L93.7496 48.9849C93.8079 37.0553 87.5679 25.9384 77.2555 19.6977L77.2181 19.6755ZM46.5368 24.9018C55.0139 20.106 65.4242 20.1859 73.8256 25.1108C82.1613 30.1642 87.2569 39.1906 87.2177 48.9311C87.0139 58.5935 81.5133 67.9893 74.2084 75.5105L74.2032 75.5156C70.016 79.8461 65.3358 83.6775 60.258 86.9327C60.2101 86.9577 60.1609 86.9802 60.1113 87.0005C52.3662 82.1057 45.5654 75.8701 40.0348 68.5876C35.5924 62.7519 33.0568 55.6945 32.7824 48.375C32.7963 38.6461 38.0618 29.6965 46.5368 24.9018ZM54.9817 43.9633C57.0176 41.9511 60.0503 41.3694 62.6737 42.4551C65.3071 43.545 67.0621 46.1268 67.0521 49.0307V49.0527C67.0586 50.9456 66.3013 52.751 64.967 54.0693C63.6352 55.3859 61.8406 56.108 59.9872 56.0952L59.9637 56.0948C57.1299 56.0948 54.5318 54.3992 53.4209 51.732C52.3061 49.0561 52.9353 45.9856 54.9817 43.9633ZM65.2291 36.6017C60.1161 34.4857 54.23 35.6435 50.3282 39.4997C46.4368 43.3457 45.2813 49.115 47.3675 54.1227C49.4558 59.1354 54.4077 62.4504 59.9519 62.4551C63.5856 62.4775 67.0651 61.0583 69.6206 58.5329C72.1738 56.0096 73.594 52.5912 73.5844 49.0416C73.5987 43.6361 70.3278 38.712 65.2291 36.6017ZM76.0501 98.6398C77.8543 98.6398 79.3162 100.064 79.3162 101.82C79.3162 103.577 77.8543 105 76.0501 105H43.67C41.8662 105 40.4039 103.577 40.4039 101.82C40.4039 100.064 41.8662 98.6398 43.67 98.6398H76.0501Z"
                                                            fill="#121212"
                                                        />
                                                    </svg>
                                                </div>
                                            </Marker>
                                        ))}

                                        {selectedLocation && (
                                            <Popup
                                                longitude={selectedLocation.coordinates[0]}
                                                latitude={selectedLocation.coordinates[1]}
                                                onClose={() => setSelectedLocation(null)}
                                                closeOnClick={false}
                                                offsetTop={-10}
                                            >
                                                <div className="p-2">
                                                    <h3 className="text-lg font-medium text-gray-900">
                                                        {selectedLocation.name}
                                                    </h3>
                                                    <p className="mt-1 text-gray-800">
                                                        {selectedLocation.description}
                                                    </p>

                                                </div>
                                            </Popup>
                                        )}
                                    </Map>
    </div>
  );
}
