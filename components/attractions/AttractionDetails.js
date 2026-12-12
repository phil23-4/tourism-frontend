import { useMemo, useState, useEffect } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import Information from '../tours/InformationCard';
import ExperienceCard from '../common/ExperienceCard';
import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/outline';
import { StarIcon } from '@heroicons/react/solid';
import Activity from './Tours/Activities';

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

export default function AttractionDetails({ attraction }) {
    const [mapError, setMapError] = useState(false);
    const [selectedSpot, setSelectedSpot] = useState(null);
    const [viewState, setViewState] = useState({
        longitude: attraction.location.coordinates[0],
        latitude: attraction.location.coordinates[1],
        zoom: 14,
    });

    const [selectedLocation, setSelectedLocation] = useState(null);

    const bounds = useMemo(() => {
        const highlightSpots = attraction.highlightSpots || [];
        if (!highlightSpots.length) return null;

        const coordinates = highlightSpots.map((loc) => loc.coordinates);
        const lngs = coordinates.map((coord) => coord[0]);
        const lats = coordinates.map((coord) => coord[1]);

        return [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
        ];
    }, [attraction.highlightSpots]);

    useEffect(() => {
        setSelectedSpot(null);
        setMapError(false);
        setViewState({
            longitude: attraction.location.coordinates[0],
            latitude: attraction.location.coordinates[1],
            zoom: 14,
        });
    }, [attraction]);

    return (
        <div className="relative max-w-7xl overflow-hidden px-6 py-14 sm:py-16 lg:overflow-visible lg:px-8">
            <div className="mx-auto grid max-w-2xl grid-cols-1 gap-x-8 gap-y-16 lg:mx-0 lg:max-w-none lg:grid-cols-3 lg:items-start lg:gap-y-10">
                {/* Main content - Takes up 2/3 */}
                <div className="lg:col-span-2">
                    <div className="lg:max-w-full">
                        <div className="mt-10 lg:mt-0">
                            <h2 className="text-2xl font-bold tracking-tight border-b pb-12 border-gray-700 text-gray-300">
                                {attraction.summary}
                            </h2>

                            {/* Description Section */}
                            <div className="mt-4">
                                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                                    Description
                                </h2>
                                <div className="mt-8 text-base/7 text-gray-200 border-b pb-12 border-gray-700">
                                    {attraction.description}
                                </div>
                            </div>

                            {/* What You'll Do Section */}
                            <div className="mt-4 border-b pb-12 border-gray-700">
                                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                                    Highlight Spots
                                </h2>
                                {/* Timeline */}

                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10 mt-10 lg:mb-14">
                                    {(attraction.highlightSpots || []).map((location, index) => (
                                        <a key={location.name || index} class="group focus:outline-hidden  rounded-xl p-5 transition hover:bg-white/10 focus:bg-white/10" href="#">
                                            <div class="relative pt-[50%] sm:pt-[70%] rounded-xl overflow-hidden">
                                                <img class="size-full absolute top-0 start-0  object-cover group-hover:scale-125 group-focus:scale-105 group-hover:grayscale transition-transform duration-500 ease-in-out rounded-xl" src={location.image[0]?.url || '/images/profile.jpg'} onError={(e) => {
                                                    e.target.onerror = null; // Prevent infinite loop if fallback also fails
                                                    e.target.src = '/images/big_five.png'; // Set fallback image if the default fails
                                                }} alt={location.name} />
                                                <span class="absolute top-0  right-0 rounded-bl-xl rounded-tr-xl  text-xs font-medium bg-gray-800 text-white py-1.5 px-3 dark:bg-neutral-900">
                                                    Highlight
                                                </span>
                                            </div>

                                            <div class="mt-7">
                                                <h3 class="text-xl font-semibold text-gray-800 group-hover:text-gray-600 dark:text-neutral-300 dark:group-hover:text-white">
                                                    {location.name}
                                                </h3>
                                                <p class="mt-3 text-gray-800 dark:text-neutral-200 line-clamp-3">
                                                    {location.description}
                                                </p>
                                                <div className="flex mt-5 gap-x-1 items-center cursor-pointer text-white group-hover:text-yellow-500 mb-4 font-medium">
                                                    <span className="mr-2">Explore Spot</span>
                                                    <ArrowRightIcon className="w-4 h-4 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                                                </div>
                                            </div>
                                        </a>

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


                            {/* Map Section */}
                            <div className="mt-4 border-b pb-12 border-gray-700">
                                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                                    Location
                                </h2>
                                <div className="mt-6">
                                    <Map
                                        initialViewState={{
                                            longitude: (attraction.highlightSpots?.[0] || attraction.location).coordinates[0],
                                            latitude: (attraction.highlightSpots?.[0] || attraction.location).coordinates[1],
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
                                        {(attraction.highlightSpots || []).map((location, index) => (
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
                                                            fill-rule="evenodd"
                                                            clip-rule="evenodd"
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
                            </div>

                            {/* Photo Gallery */}
                            <div className="mt-4 border-b pb-12 border-gray-700">
                                <h2 className="text-xl font-bold tracking-tight text-gray-300">
                                    Photo Gallery
                                </h2>
                                <div className="grid mt-12 grid-cols-1 md:grid-cols-2 gap-4">
                                    {(attraction.images || []).map((image, index) => (
                                        <div
                                            key={index}
                                            className="group block relative overflow-hidden rounded-lg"
                                        >
                                            <Image
                                                className="w-full size-40 object-cover group-hover:scale-105 transition-all duration-300 rounded-2xl bg-neutral-800"
                                                src={image.url}
                                                alt={`Attraction Image ${index + 1}`}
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
                                <h3 className="text-xl font-medium text-gray-400">Activities</h3>
                                {/* List of Avtivities */}

                                {attraction.tours && attraction.tours.length > 0 ? (<div className='mt-8 grid grid-cols-1 gap-4'>{attraction.tours.map((tour, index) => (
                                    <><Activity key={index} tour={tour} index={index} tag={tour.difficulty} height='small' />
                                        <ExperienceCard experience={tour} index={index} tag={tour.difficulty} height='small' key={tour.id} />
                                        <motion.div
                                            key={tour.id}
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.2 }}
                                            className="group relative overflow-hidden rounded-lg"
                                        >
                                            <div className="aspect-w-3 aspect-h-3">
                                                <Image
                                                    src={tour.mainImage?.url || '/images/hero.svg'}
                                                    alt={tour.name}
                                                    layout="fill"
                                                    objectFit="cover"
                                                    className="transition-transform duration-300 group-hover:scale-110"
                                                />
                                            </div>
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                                            <div className="absolute top-6 left-6 z-30">
                                                <div
                                                    className="flex items-center gap-2 bg-white backdrop-blur-sm px-3 py-1.5 rounded-lg"
                                                    role="banner"
                                                >
                                                    <span className="text-xs flex font-medium text-black">
                                                        <StarIcon className="w-4 h-4 mr-1 text-yellow-700" />{' '}
                                                        {tour.ratingsAverage}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="absolute bottom-0 left-0 right-0 p-6 group-hover:bg-dark/90 transition">
                                                <span className="text-gray-100 text-sm font-bold capitalize">
                                                    Difficulty:   {tour.difficulty}
                                                </span>
                                                <h3 className="text-gray-200 text-lg py-2">{tour.name}</h3>
                                                <Link href={`/tours/${tour.slug}`} passHref>
                                                    <a
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex gap-2 items-center text-sm  text-white group-hover:text-yellow-300 font-medium"
                                                    >
                                                        Explore
                                                        <ArrowRightIcon className="w-4 h-4 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                                                    </a>
                                                </Link>
                                            </div>
                                        </motion.div></>
                                ))}</div>) : (<div className="text-center mt-4 py-12 bg-gray-800/50 rounded-lg">
                                    <svg
                                        className="mx-auto h-12 w-12 text-gray-400"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                        />
                                    </svg>
                                    <h3 className="mt-2 text-sm font-medium text-gray-200">
                                        No tours available
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-400">
                                        There are currently no tours available for this attraction.
                                    </p>
                                </div>)}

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
    )
}