import { useMemo, useState } from 'react';
import { StarIcon as SolidStarIcon } from '@heroicons/react/solid';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import AttractionGallery from '../attractions/AttractionGallery';
import Image from 'next/image';

export default function TourDetailss({ tour }) {
  const fullStars = useMemo(
    () => Math.floor(tour.ratingsAverage),
    [tour.ratingsAverage]
  );
  const [selectedLocation, setSelectedLocation] = useState(null);
  // Calculate the bounds for the map based on all locations
  const bounds = useMemo(() => {
    if (!tour.locations.length) return null;

    const coordinates = tour.locations.map((loc) => loc.coordinates);
    const lngs = coordinates.map((coord) => coord[0]);
    const lats = coordinates.map((coord) => coord[1]);

    return [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ];
  }, [tour.locations]);

  return (
    <div className="relative  max-w-7xl overflow-hidden px-6 py-14 sm:py-16 lg:overflow-visible lg:px-0">
      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-x-8 gap-y-16 lg:mx-0 lg:max-w-none lg:grid-cols-2 lg:items-start lg:gap-y-10">
        <div className="lg:col-span-3 lg:col-start-1 lg:row-start-1 lg:mx-auto lg:grid lg:w-auto lg:max-w-full lg:grid-cols-2 lg:gap-x-4 lg:px-8">
          <div className="lg:pr-4">
            <div className="lg:max-w-lg">
              <div className="mt-10 lg:mt-0">
                <h2 className="text-2xl font-bold tracking-tight border-b pb-12 border-gray-700 text-gray-300">
                  {tour.summary}
                </h2>
                <div className="mt-4">
                  <h2 className="text-xl font-bold tracking-tight text-gray-300">
                    Description
                  </h2>
                  <div className="mt-8 text-base/7 text-gray-200 border-b pb-12 border-gray-700">
                    {tour.description}
                  </div>
                </div>
                <div className="mt-4">
                  <h2 className="text-xl font-bold tracking-tight text-gray-300">
                    What You&apos;ll do
                  </h2>
                  <div className="mt-8 text-base/7 text-gray-200 border-b pb-12 border-gray-700">
                    {tour.description}
                  </div>
                </div>
                <div className="mt-4">
                  <h2 className="text-xl font-bold tracking-tight text-gray-300">
                    Amenities
                  </h2>
                  <div className="mt-8 text-base/7 text-gray-200 border-b pb-12 border-gray-700">
                    {tour.description}
                  </div>
                </div>
                <div className="mt-4">
                  <h2 className="text-xl font-bold tracking-tight text-gray-300">
                    Tour Guide Information
                  </h2>
                  <div className="mt-8 text-base/7 text-gray-200 border-b pb-12 border-gray-700">
                    {tour.description}
                  </div>
                </div>
                <div className="mt-4 border-b pb-12 border-gray-700">
                  <h2 className="text-xl font-bold tracking-tight text-gray-300">
                    Where we&apos;ll meet
                  </h2>
                  <div className="mt-6">
                    <Map
                      initialViewState={{
                        longitude: tour.locations[0].coordinates[0],
                        latitude: tour.locations[0].coordinates[1],
                        zoom: 12,
                      }}
                      style={{
                        width: '100%',
                        height: 400,
                        borderRadius: '1rem',
                      }}
                      mapStyle="mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2"
                      mapboxAccessToken={
                        process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
                      }
                      fitBounds={bounds}
                      fitBoundsOptions={{ padding: 20 }}
                    >
                      {tour.locations.map((location, index) => (
                        <Marker
                          key={index}
                          longitude={location.coordinates[0]}
                          latitude={location.coordinates[1]}
                          onClick={() => setSelectedLocation(location)}
                        >
                          <div className="bg-yellow-500 p-1 rounded-full cursor-pointer">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              className="h-6 w-6 text-black"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 11c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 11v10m0 0H9m3 0h3"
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
                            <h3 className="text-lg font-medium text-gray-200">
                              Day {selectedLocation.day}
                            </h3>
                            <p className="mt-1 text-gray-400">
                              {selectedLocation.description}
                            </p>
                            <p className="mt-2 text-sm text-gray-500">
                              {selectedLocation.address}
                            </p>
                          </div>
                        </Popup>
                      )}
                    </Map>
                  </div>
                </div>
                <div className="mt-4 border-b pb-12 border-gray-700">
                  <h2 className="text-xl font-bold tracking-tight text-gray-300">
                    Photo Gallery
                  </h2>
                  {/* Image Grid */}
                  <div className="grid mt-12 drid-cols-1 gap-4">
                    {tour.images.map((image, index) => (
                      <div
                        key={index}
                        className="group block relative overflow-hidden rounded-lg"
                      >
                        <Image
                          className="w-full size-40 object-cover  rounded-2xl bg-neutral-800"
                          src={image.url}
                          alt={`Tour Image ${index + 1}`}
                          layout="responsive"
                          width={500}
                          height={300}
                        />
                      </div>
                    ))}
                  </div>
                  {/* End Image Grid */}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="-mt-12  p-12 lg:sticky lg:top-4 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:overflow-hidden">
          <div className="mt-8 grid grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm text-gray-400">Duration</h3>
              <p className="mt-1 text-lg font-medium text-gray-200">
                {tour.duration} days
              </p>
            </div>
            <div>
              <h3 className="text-sm text-gray-400">Group Size</h3>
              <p className="mt-1 text-lg font-medium text-gray-200">
                Max {tour.maxGroupSize} people
              </p>
            </div>
            <div>
              <h3 className="text-sm text-gray-400">Difficulty</h3>
              <p className="mt-1 text-lg font-medium text-gray-200 capitalize">
                {tour.difficulty}
              </p>
            </div>
            <div>
              <h3 className="text-sm text-gray-400">Price</h3>
              <p className="mt-1 text-lg font-medium text-gray-200">
                ${tour.price}
                {tour.priceDiscount && (
                  <span className="ml-2 text-sm text-gray-400 line-through">
                    ${tour.price + tour.priceDiscount}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
        <div className="-mt-6 lg:col-span-3 lg:col-start-1 lg:row-start-2 lg:mx-auto lg:grid lg:w-auto lg:max-w-7xl lg:grid-cols-2 lg:gap-x-8 lg:px-8">
          <div className="lg:pr-4">
            <div className="max-w-xl text-base/7 text-gray-200 lg:max-w-lg">
              <h2 className=" text-2xl font-bold tracking-tight text-gray-300">
                Additional Information
              </h2>
              <p className="mt-6">
                Id orci tellus laoreet id ac. Dolor, aenean leo, ac etiam
                consequat in. Convallis arcu ipsum urna nibh. Pharetra, euismod
                vitae interdum mauris enim, consequat vulputate nibh. Maecenas
                pellentesque id sed tellus mauris, ultrices mauris. Tincidunt
                enim cursus ridiculus mi. Pellentesque nam sed nullam sed diam
                turpis ipsum eu a sed convallis diam.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
