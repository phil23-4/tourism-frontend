import { useMemo, useState } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import Information from './InformationCard';
import TourGuidesInfo from './TourGuidesInfo';

const amenitiesData = [
  {
    name: 'Free Cancellation',
    description: 'Cancel up to 24 hours in advance for a full refund.',
    icon: '/icons/svg/close-circle.svg',
  },
  {
    name: 'Free Wi-Fi',
    description: 'Stay connected with complimentary Wi-Fi access.',
    icon: 'https://example.com/icon2.png',
  },
  {
    name: 'Airport Transfer',
    description: 'Convenient airport pickup and drop-off services.',

    icon: 'https://example.com/icon3.png',
  },
  {
    name: 'Photography',
    description:
      'Capture your memories with professional photography services.',
    icon: 'https://example.com/icon4.png',
  },
  {
    name: 'Local Snacks',
    description: 'Enjoy complimentary local snacks during the tour.',
    icon: 'https://example.com/icon5.png',
  },
  {
    name: 'Guided Tours',
    description: 'Expert local guides to enhance your experience.',
    icon: 'https://example.com/icon6.png',
  },
];

const tourGuides = [
  {
    name: 'John Wick',
    language: 'English',
    role: 'Lead Guide',
    experience: 'Guided since 2012',
    image: '/images/profile.jpg',
    description:
      'John is a seasoned tour guide with over a decade of experience. He is passionate about sharing his knowledge and love for travel with others.',

    info: [
      {
        name: 'Reviews',
        description:
          'John is an amazing guide! He made our trip unforgettable.',
      },
      {
        name: 'Cancellation Policy',
        description:
          'Free cancellation available 24 hours before the start time',
      },
    ],
  },
  {
    name: 'Jane Doe',
    language: 'Spanish',
    role: 'Tour Guide',
    experience: 'Guided since 2015',
    image: '/images/profile.jpg',
    description:
      'Jane is an enthusiastic guide who loves to share the beauty of the region with her guests.',
    info: [
      {
        name: 'Reviews',
        description:
          'Jane provided an incredible experience, full of insights and fun!',
      },
      {
        name: 'Cancellation Policy',
        description:
          'Free cancellation available 24 hours before the start time',
      },
    ],
  },
];

const addionalInfo = [
  {
    name: 'Not recommended for travelers with back problems and pregnant',
  },
  {
    name: 'No heart problems or other serious medical conditions',
  },
  {
    name: 'Travelers required to have a moderate physical fitness level',
  },
  {
    name: 'Confirmation will be received at time of booking',
  },
  {
    name: 'The minimum age specified to take part in the tour is 6 years to 50 years',
  },
  {
    name: 'Children under 16 years of age must be accompanied by their parents or a known adult.',
  },
];

export default function TourDetails({ tour }) {
  const [selectedLocation, setSelectedLocation] = useState(null);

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
    <div className="relative max-w-7xl overflow-hidden px-6 py-14 sm:py-16 lg:overflow-visible lg:px-8">
      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-x-8 gap-y-16 lg:mx-0 lg:max-w-none lg:grid-cols-3 lg:items-start lg:gap-y-10">
        {/* Main content - Takes up 2/3 */}
        <div className="lg:col-span-2">
          <div className="lg:max-w-full">
            <div className="mt-10 lg:mt-0">
              <h2 className="text-2xl font-bold tracking-tight border-b pb-12 border-gray-700 text-gray-300">
                {tour.summary}
              </h2>

              {/* Description Section */}
              <div className="mt-4">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Description
                </h2>
                <div className="mt-8 text-base/7 text-gray-200 border-b pb-12 border-gray-700">
                  {tour.description}
                </div>
              </div>

              {/* What You'll Do Section */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  What You&apos;ll do
                </h2>
                {/* Timeline */}

                <div className="grid grid-cols-1 lg:grid-cols-3 mt-6 gap-4">
                  {tour.locations.map((location, index) => (
                    <Information
                      key={`${location.day}-${index}`}
                      index={index}
                      item={{
                        name: location.day,
                        description: location.description,
                      }}
                    />
                  ))}
                </div>

                {/* End Timeline */}
              </div>

              {/* Amenities Section */}
              <div className="mt-4  border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Amenities
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 mt-6 gap-4">
                  {amenitiesData.map((amenity, index) => (
                    <Information key={amenity.name || index} index={index} item={amenity} />
                  ))}
                </div>
              </div>

              {/* Tour Guide Information */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Tour Guide Information
                </h2>

                {tourGuides.map((guide, index) => (
                  <TourGuidesInfo guide={guide} index={index} key={index} />
                ))}
              </div>

              {/* Map Section */}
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
                            Day {selectedLocation.day}
                          </h3>
                          <p className="mt-1 text-gray-800">
                            {selectedLocation.description}
                          </p>
                          <p className="mt-2 text-sm text-gray-900">
                            {selectedLocation.address}
                          </p>
                        </div>
                      </Popup>
                    )}
                  </Map>
                </div>
              </div>

              {/* Photo Gallery */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Photo Gallery
                </h2>
                <div className="grid mt-12 grid-cols-1 md:grid-cols-2 gap-4">
                  {(tour.images || []).map((image, index) => (
                    <div
                      key={index}
                      className="group block relative overflow-hidden rounded-lg"
                    >
                      <Image
                        className="w-full size-40 object-cover group-hover:scale-105 transition-all duration-300 rounded-2xl bg-neutral-800"
                        src={image.url}
                        alt={`Tour Image ${index + 1}`}
                        layout="responsive"
                        width={500}
                        height={300}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar content - Takes up 1/3 */}
        <div className="lg:sticky lg:top-20 lg:h-fit">
          <div className="rounded-2xl bg-gray-900/5 border border-gray-700 p-8">
            <div className="grid grid-cols-1 gap-4">
              <div className="border-b pb-4 border-gray-700">
                <h3 className="text-xl font-medium text-gray-400">From</h3>
                <p className="mt-4 text-4xl font-bold tracking-wider text-white">
                  ${tour.priceDiscount ?? tour.price}
                  {tour.priceDiscount != null && (
                    <span className="ml-2 text-sm text-gray-400 line-through">
                      ${tour.price}
                    </span>
                  )}
                  <span className="text-lg tracking-wide font-normal text-gray-400 ml-2">
                    / Person
                  </span>
                </p>
              </div>
              <div className="flex justify-between border-b pb-4 border-gray-700">
                <div>
                  <h3 className="text-sm lg:text-xs text-gray-400">
                    Group Size
                  </h3>
                  <p className="mt-1 font-medium text-gray-200">
                    Max {tour.maxGroupSize} people
                  </p>
                </div>
                <div>
                  <h3 className="text-sm lg:text-xs text-gray-400">
                    Difficulty
                  </h3>
                  <p className="mt-1 font-medium text-gray-200 capitalize">
                    {tour.difficulty}
                  </p>
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium mt-2 text-gray-100">
                  Schedule a Tour
                </h3>
                <p className="mt-2 text-sm text-gray-400">
                  Reach out us to see if our schedule works for you this week to
                  start your journey experience and tour with us!
                </p>

                <form>
                  <div className="mt-4 mb-2 sm:mb-4">
                    <label
                      htmlFor="hs-tour-registration-name-1"
                      className="block mb-2 text-sm font-medium dark:text-white"
                    >
                      Full name
                    </label>
                    <input
                      type="text"
                      id="hs-tour-registration-name-1"
                      className="py-2.5 sm:py-3 px-4 block w-full border-gray-200 rounded-lg sm:text-sm focus:border-yellow-500 focus:ring-yellow-500 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:placeholder-neutral-500 dark:focus:ring-neutral-600"
                      placeholder="Full name"
                    />
                  </div>
                  <div className="mb-2 sm:mb-4">
                    <label
                      htmlFor="hs-tour-registration-guests-1"
                      className="block mb-2 text-sm font-medium dark:text-white"
                    >
                      Number of visitors
                    </label>
                    <input
                      type="number"
                      id="hs-tour-guests-name-1"
                      className="py-2.5 sm:py-3 px-4 block w-full border-gray-200 rounded-lg sm:text-sm focus:border-yellow-500 focus:ring-yellow-500 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:placeholder-neutral-500 dark:focus:ring-neutral-600"
                      placeholder="Enter visitor total"
                    />
                  </div>

                  <div className="mb-2 sm:mb-4">
                    <label
                      htmlFor="hs-tour-registration-email-1"
                      className="block mb-2 text-sm font-medium dark:text-white"
                    >
                      Email address
                    </label>
                    <input
                      type="email"
                      id="hs-tour-registration-email-1"
                      className="py-2.5 sm:py-3 px-4 block w-full border-gray-200 rounded-lg sm:text-sm focus:border-yellow-500 focus:ring-yellow-500 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:placeholder-neutral-500 dark:focus:ring-neutral-600"
                      placeholder="eg. yourname@email.com"
                    />
                    <p
                      className="mt-2 text-sm text-neutral-500"
                      id="hs-input-helper-text"
                    >
                      We&apos;ll never share your details.
                    </p>
                  </div>

                  <div className="-mt-2">
                    <label
                      htmlFor="hs-tour-registration-start-date-1"
                      className="block mb-2 text-sm font-medium dark:text-white"
                    >
                      Preferred Start Date
                    </label>
                    <div className="mt-1">
                      {/* Datepicker */}
                      <div className="relative mt-2">
                        <input
                          type="date"
                          id="hs-tour-registration-start-date-1"
                          className="py-2.5 sm:py-3 px-4 block w-full border-gray-200 rounded-lg sm:text-sm focus:border-yellow-500 focus:ring-yellow-500 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:placeholder-neutral-500 dark:focus:ring-neutral-600"
                        />
                      </div>
                      {/* End Datepicker */}
                    </div>
                  </div>

                  <div className="mt-6 grid">
                    <button
                      type="submit"
                      className="w-full py-3 px-4 inline-flex justify-center items-center gap-x-2 text-sm font-medium rounded-lg border border-transparent bg-yellow-600 text-gray-900 hover:bg-yellow-700 focus:outline-hidden focus:bg-yellow-700 disabled:opacity-50 disabled:pointer-events-none"
                    >
                      Check Tour Availability
                    </button>
                  </div>
                </form>
                {/* End Comment Form */}
              </div>
            </div>
          </div>
        </div>
        {/* Additional Information Section */}
        <div className="-mt-4 lg:-mt-2 lg:col-span-2">
          <div className="text-base/7 text-gray-200">
            <h2 className="text-2xl font-bold tracking-tight text-gray-300">
              Additional Information
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 mt-6 gap-4">
              {addionalInfo.map((info, index) => (
                <Information
                  key={info.name || index}
                  index={index}
                  item={{ name: info.name, description: '' }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
