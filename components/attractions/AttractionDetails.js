/* eslint-disable @next/next/no-img-element -- remote/arbitrary image sources; next/image needs allow-listed domains and known dimensions */
import { useMemo } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import ExperienceCard from '../common/ExperienceCard';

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
    const bounds = useMemo(() => {
        const highlightSpots = attraction.highlightSpots || [];
        if (!highlightSpots.length) return null;

        const coordinates = highlightSpots
            .filter((loc) => Array.isArray(loc.coordinates))
            .map((loc) => loc.coordinates);
        if (!coordinates.length) return null;
        const lngs = coordinates.map((coord) => coord[0]);
        const lats = coordinates.map((coord) => coord[1]);

        return [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
        ];
    }, [attraction.highlightSpots]);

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
                                                <img className="size-full absolute top-0 start-0  object-cover group-hover:scale-125 group-focus:scale-105 group-hover:grayscale transition-transform duration-500 ease-in-out rounded-xl" src={location.image?.[0]?.url || '/images/profile.jpg'} onError={(e) => {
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
                                            </div>
                                        </div>

                                    ))}
                                </div>

                                {/* End Timeline */}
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
            </div>
        </div>
    );
}