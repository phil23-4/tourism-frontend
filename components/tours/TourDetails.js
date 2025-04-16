import { useMemo, useState } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import Image from 'next/image';
import { LocationMarkerIcon } from '@heroicons/react/solid';
import { ChatAlt2Icon, BadgeCheckIcon } from '@heroicons/react/outline';

const amenitiesData = [
  {
    name: 'Free Cancellation',
    description: 'Cancel up to 24 hours in advance for a full refund.',
    icon: 'https://example.com/icon1.png',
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
    experience: 'Guided since 2015',
    image: '/images/profile2.jpg',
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
function Information({ item, index }) {
  return (
    <a
      key={index}
      className="group flex flex-col bg-white border border-gray-200 shadow-2xs rounded-xl hover:shadow-md focus:outline-hidden focus:shadow-md transition dark:bg-neutral-900 dark:border-neutral-800"
      href="#"
    >
      <div class="p-4 md:p-5">
        <div class="flex gap-x-5">
          <svg
            class="mt-1 shrink-0 size-5 text-gray-800 dark:text-neutral-200"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <path d="M12 17h.01" />
          </svg>

          <div class="grow">
            <h3 class="group-hover:text-yellow-600 font-semibold text-gray-800 dark:group-hover:text-neutral-400 dark:text-neutral-200">
              {item.name}
            </h3>
            <p class="text-sm text-gray-500 dark:text-neutral-500">
              {item.description}
            </p>
          </div>
        </div>
      </div>
    </a>
  );
}
export default function TourDetails({ tour }) {
  const fullStars = useMemo(
    () => Math.floor(tour.ratingsAverage),
    [tour.ratingsAverage]
  );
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
                    <Information index={index} item={amenity} />
                  ))}
                </div>
              </div>

              {/* Tour Guide Information */}
              <div className="mt-4 border-b pb-12 border-gray-700">
                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                  Tour Guide Information
                </h2>

                {tourGuides.map((item, index) => (
                  <div>
                    <div
                      key={index}
                      className="flex mt-6 gap-4 border-b pb-4 border-gray-700"
                    >
                      <div className="flex">
                        <Image
                          src={'/images/profile.jpg'}
                          alt="Profile"
                          width={60}
                          height={60}
                          className="rounded-2xl bg-slate-500"
                        />
                        <div className="mx-4">
                          <h3 className="text-xl text-gray-200 font-medium">
                            Lead Guide:{' '}
                            <span className="font-normal"> John Wick </span>
                          </h3>
                          <div className="flex mt-1 flex-row gap-8">
                            <div className="flex flex-row gap-1">
                              <ChatAlt2Icon className="h-5 w-5 text-gray-200" />
                              <p className="text-sm text-gray-200 ">
                                Guides in English
                              </p>
                            </div>
                            <div className="flex flex-row gap-1">
                              <BadgeCheckIcon className="h-5 w-5 text-gray-200" />
                              <p className="text-sm text-gray-200 ">
                                Guided since 2012
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 text-gray-200">
                      <p>Some description about the tour guide </p>
                      <div className="flex flex-row gap-4 mt-6">
                        {item.info.map((info, index) => (
                          <Information item={info} index={index} />
                        ))}
                      </div>
                    </div>
                  </div>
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
                  {tour.images.map((image, index) => (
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
                  ${tour.price}
                  {tour.priceDiscount && (
                    <span className="ml-2 text-sm text-gray-400 line-through">
                      ${tour.price + tour.priceDiscount}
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
                      class="mt-2 text-sm text-neutral-500"
                      id="hs-input-helper-text"
                    >
                      We'll never share your details.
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
      </div>

      {/* Additional Information Section */}
      <div className="mt-16">
        <div className="max-w-xl text-base/7 text-gray-200 lg:max-w-lg">
          <h2 className="text-2xl font-bold tracking-tight text-gray-300">
            Additional Information
          </h2>
          <p className="mt-6">
            Id orci tellus laoreet id ac. Dolor, aenean leo, ac etiam consequat
            in. Convallis arcu ipsum urna nibh. Pharetra, euismod vitae interdum
            mauris enim, consequat vulputate nibh. Maecenas pellentesque id sed
            tellus mauris, ultrices mauris. Tincidunt enim cursus ridiculus mi.
            Pellentesque nam sed nullam sed diam turpis ipsum eu a sed convallis
            diam.
          </p>
        </div>
      </div>
    </div>
  );
}
