/* eslint-disable @next/next/no-img-element -- remote/arbitrary image sources; next/image needs allow-listed domains and known dimensions */
import { useMemo, useState, useEffect } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import Information from '../tours/InformationCard';
import ExperienceCard from '../common/ExperienceCard';
import { ArrowRightIcon } from '@heroicons/react/24/outline';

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

const AttractionMapSection = dynamic(() => import('./AttractionMapSection'), {
    ssr: false,
    loading: () => (
        <div
            className="mt-6 h-[400px] w-full animate-pulse rounded-2xl bg-neutral-800"
            aria-hidden="true"
        />
    ),
});

export default function AttractionDetails({ attraction }) {
    const [mapError, setMapError] = useState(false);
    const [selectedSpot, setSelectedSpot] = useState(null);
    const [viewState, setViewState] = useState({
        longitude: attraction.location.coordinates[0],
        latitude: attraction.location.coordinates[1],
        zoom: 14,
    });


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
                                        <div key={location.name || index} className="group focus:outline-hidden  rounded-xl p-5 transition hover:bg-white/10 focus:bg-white/10">
                                            <div className="relative pt-[50%] sm:pt-[70%] rounded-xl overflow-hidden">
                                                <img className="size-full absolute top-0 start-0  object-cover group-hover:scale-125 group-focus:scale-105 group-hover:grayscale transition-transform duration-500 ease-in-out rounded-xl" src={location.image[0]?.url || '/images/profile.jpg'} onError={(e) => {
                                                    e.target.onerror = null; // Prevent infinite loop if fallback also fails
                                                    e.target.src = '/images/big_five.png'; // Set fallback image if the default fails
                                                }} alt={location.name} />
                                                <span className="absolute top-0  right-0 rounded-bl-xl rounded-tr-xl  text-xs font-medium bg-gray-800 text-white py-1.5 px-3 dark:bg-neutral-900">
                                                    Highlight
                                                </span>
                                            </div>

                                            <div className="mt-7">
                                                <h3 className="text-xl font-semibold text-gray-800 group-hover:text-gray-600 dark:text-neutral-300 dark:group-hover:text-white">
                                                    {location.name}
                                                </h3>
                                                <p className="mt-3 text-gray-800 dark:text-neutral-200 line-clamp-3">
                                                    {location.description}
                                                </p>
                                                <div className="flex mt-5 gap-x-1 items-center cursor-pointer text-white group-hover:text-yellow-500 mb-4 font-medium">
                                                    <span className="mr-2">Explore Spot</span>
                                                    <ArrowRightIcon className="w-4 h-4 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                                                </div>
                                            </div>
                                        </div>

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
                                <AttractionMapSection attraction={attraction} bounds={bounds} />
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

                                {attraction.tours && attraction.tours.length > 0 ? (
                                    <div className="mt-8 grid grid-cols-1 gap-4">
                                        {attraction.tours.map((tour, index) => (
                                            <ExperienceCard
                                                experience={tour}
                                                index={index}
                                                tag={tour.difficulty}
                                                height="small"
                                                key={tour.id}
                                            />
                                        ))}
                                    </div>
                                ) : (<div className="text-center mt-4 py-12 bg-gray-800/50 rounded-lg">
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