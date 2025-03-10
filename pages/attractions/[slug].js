import Head from 'next/head';
import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { StarIcon as SolidStarIcon } from '@heroicons/react/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/outline';
import { LocationMarkerIcon } from '@heroicons/react/solid';
import Layout from '../../components/common/Layout/layout';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import Cookies from 'js-cookie';
import { useRouter } from 'next/router';

import 'mapbox-gl/dist/mapbox-gl.css';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';

// Breadcrumbs data
const breadcrumbs = {
  breadcrumbs: [
    { id: 1, name: 'Tourism', href: '/tourism' },
    { id: 2, name: 'Attractions', href: '/attractions' },
  ],
};

// Fetch paths for static generation
export async function getStaticPaths() {
  try {
    const res = await fetch('http://localhost:3000/v1/attractions');
    const attractions = await res.json();
    const paths = attractions.attractions.results.map((attraction) => ({
      params: { slug: attraction.slug },
    }));
    return { paths, fallback: 'blocking' };
  } catch (error) {
    console.error('Failed to fetch attractions:', error);
    return { paths: [], fallback: 'blocking' };
  }
}

// Fetch data for a specific attraction
export async function getStaticProps({ params }) {
  try {
    const res = await fetch(
      `http://localhost:3000/v1/attractions/attraction/${params.slug}`
    );
    const data = await res.json();
    const relatedRes = await fetch(
      `http://localhost:3000/v1/attractions?category=${data.attraction.category}&limit=4&sortBy=-ratingsAverage`
    );
    const relatedData = await relatedRes.json();
    const relatedAttractions = relatedData.attractions.results.filter(
      (relatedAttraction) => relatedAttraction.id !== data.attraction.id
    );
    return {
      props: {
        attraction: data.attraction,
        relatedAttractions,
      },
    };
  } catch (error) {
    console.error('Failed to fetch attraction data:', error);
    return { props: { attraction: null, relatedAttractions: [] } };
  }
}

// Utility function to concatenate class names
function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

// Check if the user is logged in
function isUserLoggedIn() {
  const token = Cookies.get('jwt');
  return !!token;
}

// Breadcrumbs component
function Breadcrumbs({ breadcrumbs }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol
        role="list"
        className="max-w-2xl mx-auto px-4 flex items-center space-x-2 sm:px-6 lg:max-w-7xl lg:px-8"
      >
        {breadcrumbs.map((breadcrumb) => (
          <li key={breadcrumb.id}>
            <div className="flex items-center">
              <Link href={breadcrumb.href}>
                <a className="mr-2 text-sm font-medium text-gray-200">
                  {breadcrumb.name}
                </a>
              </Link>
              <svg
                width={16}
                height={20}
                viewBox="0 0 16 20"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="w-4 h-5 text-gray-300"
              >
                <path d="M5.697 4.34L8.98 16.532h1.327L7.025 4.341H5.697z" />
              </svg>
            </div>
          </li>
        ))}
        <li className="text-sm">
          <a
            href="#"
            aria-current="page"
            className="font-medium text-gray-500 hover:text-gray-600"
          >
            {breadcrumbs[breadcrumbs.length - 1].name}
          </a>
        </li>
      </ol>
    </nav>
  );
}

// CustomMarker component
function CustomMarker({ type, onClick, children }) {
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

// Attraction component
function Attraction({ attraction, relatedAttractions }) {
  const router = useRouter();

  // State declarations
  const [isLoading, setIsLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [viewState, setViewState] = useState({
    longitude: attraction.location.coordinates[1],
    latitude: attraction.location.coordinates[0],
    zoom: 14,
  });

  // Memoized values
  const fullStars = useMemo(
    () => Math.floor(attraction.ratingsAverage),
    [attraction.ratingsAverage]
  );
  const halfStars = useMemo(
    () => (attraction.ratingsAverage % 1 >= 0.5 ? 1 : 0),
    [attraction.ratingsAverage]
  );
  const emptyStars = useMemo(
    () => 5 - fullStars - halfStars,
    [fullStars, halfStars]
  );
  const descriptionParts = useMemo(
    () => attraction.description.split('\n').filter(Boolean),
    [attraction.description]
  );
  const reviews = useMemo(() => attraction.reviews, [attraction.reviews]);

  // Effects
  useEffect(() => {
    const handleStart = () => setIsLoading(true);
    const handleComplete = () => {
      setIsLoading(false);
      window.scrollTo(0, 0);
    };
    const handleError = () => setIsLoading(false);

    router.events.on('routeChangeStart', handleStart);
    router.events.on('routeChangeComplete', handleComplete);
    router.events.on('routeChangeError', handleError);

    return () => {
      router.events.off('routeChangeStart', handleStart);
      router.events.off('routeChangeComplete', handleComplete);
      router.events.off('routeChangeError', handleError);
    };
  }, [router]);

  useEffect(() => {
    setLoggedIn(isUserLoggedIn());
  }, []);

  useEffect(() => {
    setSelectedSpot(null);
    setMapError(false);
    setViewState({
      longitude: attraction.location.coordinates[1],
      latitude: attraction.location.coordinates[0],
      zoom: 14,
    });
  }, [attraction]);

  // Loading state check
  if (isLoading) {
    return (
      <Layout>
        <LoadingSpinner />
      </Layout>
    );
  }

  return (
    <Layout key={attraction.id}>
      <Head>
        <title>{attraction.attractionName} | Visit Zimbabwe</title>
      </Head>
      <div className="relative isolate overflow-hidden lg:overflow-visible lg:px-0">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <svg
            aria-hidden="true"
            className="absolute top-0 opacity-20 left-[max(50%,25rem)] h-[64rem] w-[128rem] -translate-x-1/2 stroke-yellow-200 [mask-image:radial-gradient(64rem_64rem_at_top,white,transparent)]"
          >
            <defs>
              <pattern
                x="50%"
                y={-1}
                id="e813992c-7d03-4cc4-a2bd-151760b470a0"
                width={200}
                height={200}
                patternUnits="userSpaceOnUse"
              >
                <path d="M100 200V.5M.5 .5H200" fill="none" />
              </pattern>
            </defs>
            <svg x="50%" y={-1} className="overflow-visible fill-yellow-50">
              <path
                d="M-100.5 0h201v201h-201Z M699.5 0h201v201h-201Z M499.5 400h201v201h-201Z M-300.5 600h201v201h-201Z"
                strokeWidth={0}
              />
            </svg>
            <rect
              fill="url(#e813992c-7d03-4cc4-a2bd-151760b470a0)"
              width="100%"
              height="100%"
              strokeWidth={0}
            />
          </svg>
        </div>
        <div className="pt-6">
          <Breadcrumbs breadcrumbs={breadcrumbs.breadcrumbs} />

          {/* Attraction Image gallery */}
          <div className="mx-auto mt-6 max-w-2xl sm:px-6 lg:grid lg:max-w-7xl lg:grid-cols-3 lg:gap-x-8 lg:px-8">
            {/* Main image - visible on mobile and desktop */}
            <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg lg:block">
              <Image
                alt={attraction.attractionName}
                src={attraction.mainImage.url}
                layout="fill"
                objectFit="cover"
                priority
                className="h-full w-full image-hover"
              />
            </div>

            {/* Secondary images - hidden on mobile */}
            <div className="hidden lg:grid lg:grid-cols-1 lg:gap-y-8">
              <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
                <Image
                  alt={attraction.attractionName}
                  src={attraction.images[0].url}
                  layout="fill"
                  objectFit="cover"
                  className="image-hover"
                />
              </div>
              <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
                <Image
                  alt={attraction.attractionName}
                  src={attraction.images[1].url}
                  layout="fill"
                  objectFit="cover"
                  className="image-hover"
                />
              </div>
            </div>

            {/* Third image - hidden on mobile */}
            <div className="hidden lg:block aspect-h-5 aspect-w-4 lg:overflow-hidden lg:rounded-lg">
              <Image
                alt={attraction.attractionName}
                src={attraction.images[2].url}
                layout="fill"
                objectFit="cover"
                className="image-hover"
              />
            </div>
          </div>

          {/* Attraction info */}
          <div className="max-w-2xl mx-auto pt-10 pb-16 px-4 sm:px-6 lg:max-w-7xl lg:pt-16 lg:pb-24 lg:px-8 lg:grid lg:grid-cols-3 lg:grid-rows-[auto,auto,1fr] lg:gap-x-8">
            <div className="lg:col-span-2 lg:border-r lg:border-gray-200 lg:pr-8">
              <h1 className="text-2xl font-extrabold tracking-tight text-gray-200 sm:text-3xl">
                {attraction.attractionName}
              </h1>
              <div className="flex items-center mt-4">
                <div className="flex items-center">
                  <span className="mr-3 text-sm font-medium text-gray-200 hover:text-yellow-200 border-r border-gray-200 pr-3">
                    {attraction.category}{' '}
                  </span>
                  {[...Array(fullStars)].map((_, index) => (
                    <SolidStarIcon
                      key={`full-${index}`}
                      className="text-yellow-600 h-5 w-5 flex-shrink-0"
                      aria-hidden="true"
                    />
                  ))}
                  {halfStars === 1 && (
                    <OutlineStarIcon
                      key="half"
                      className="text-yellow-600 h-5 w-5 flex-shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {[...Array(emptyStars)].map((_, index) => (
                    <OutlineStarIcon
                      key={`empty-${index}`}
                      className="text-yellow-50 h-5 w-5 flex-shrink-0"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="sr-only">
                  {attraction.ratingsAverage} out of 5 stars
                </p>
                <span className="ml-3 text-sm font-medium text-gray-200 hover:text-yellow-200">
                  {attraction.reviews.length}{' '}
                  {attraction.reviews.length > 1 ? 'reviews' : 'review'}
                </span>
              </div>
            </div>

            {/* Options */}
            <div className="mt-4 lg:mt-0 lg:row-span-3">
              <h2 className="sr-only">Attraction information</h2>
              <p className="text-3xl text-gray-200"></p>
              {/* Highlight Spots */}
              <div className="mt-10">
                <h3 className="text-sm font-medium text-white">
                  Highlight Spots
                </h3>
                <div className="mt-10 space-y-4">
                  {attraction.highlightSpots.length > 0 ? (
                    <div className="">
                      {attraction.highlightSpots.map((highlight, index) => (
                        <div className="mt-4" key={index}>
                          <div className="grid sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-12">
                            <div className="md:col-span-1 lg:col-span-7">
                              <div>
                                <div className="grid grid-cols-1">
                                  <div className="col-span-1">
                                    <Image
                                      className="w-full h-full object-cover lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                                      src="/images/tours/SkyLine.jpg"
                                      height={700}
                                      width={1060}
                                      priority={true}
                                      alt="Image Description"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-2">
                                  <Image
                                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                                    src="/images/tours/Bike-Tour-Victoria-Falls.jpg"
                                    height={300}
                                    width={400}
                                    alt="Image Description"
                                  />
                                  <Image
                                    className="lg:hover:scale-105 transition-transform duration-500 ease-in-out"
                                    src="/images/tours/mountain-climbing.jpg"
                                    height={300}
                                    width={400}
                                    alt="Image Description"
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="md:col-span-1 lg:col-span-5 bg-gray-900/80">
                              <div className="pt-6 px-6 lg:px-8">
                                <span className="text-gray-100 text-xs font-bold">
                                  Highlight
                                </span>
                                <h3 className="text-gray-200 text-xs py-2">
                                  {highlight.name}
                                </h3>
                              </div>
                              <div className="pt-6 px-6 lg:px-8">
                                <p className="text-gray-200 text-xs line-clamp-5">
                                  {highlight.description}
                                </p>
                                <button className="text-yellow-600 text-xs font-bold hover:text-yellow-700">
                                  Read More
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-200 text-center">
                      No highlight spots found.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="py-10 lg:pt-6 lg:pb-16 lg:col-start-1 lg:col-span-2 lg:border-r lg:border-gray-200 lg:pr-8">
              {/* Description and details */}
              <div className="mt-10">
                <h3 className="sr-only">Description</h3>

                <div className="mt-4 space-y-6">
                  {descriptionParts.map((part, index) => (
                    <p
                      key={index}
                      className={classNames(
                        'prose lg:prose-sm text-gray-200 whitespace-pre-line',
                        index === 0
                          ? 'first-letter:text-5xl first-letter:font-bold first-letter:mr-2 first-letter:float-left'
                          : 'indent-4'
                      )}
                    >
                      {part}
                    </p>
                  ))}
                </div>
              </div>
              <div className="mt-4 lg:mt-10 lg:row-span-3">
                <h2 className="sr-only">Attraction information</h2>
                <p className="text-3xl text-gray-200"></p>
                <div className="">
                  <div className="mt-4">
                    {!mapError ? (
                      <div className="relative">
                        <Map
                          {...viewState}
                          onMove={(evt) => setViewState(evt.viewState)}
                          style={{ width: '100%', height: 400 }}
                          mapStyle="mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2"
                          mapboxAccessToken={
                            process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
                          }
                          attributionControl={true}
                          reuseMaps
                          onError={(e) => {
                            console.error('Map error:', e);
                            setMapError(true);
                          }}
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
                              <CustomMarker
                                type="highlight"
                                onClick={() => setSelectedSpot(spot)}
                              />
                            </Marker>
                          ))}

                          {/* Popup for highlight spots */}
                          {selectedSpot && (
                            <Popup
                              longitude={selectedSpot.coordinates[1]}
                              latitude={selectedSpot.coordinates[0]}
                              anchor="bottom"
                              onClose={() => setSelectedSpot(null)}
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
                                    if (element)
                                      element.scrollIntoView({
                                        behavior: 'smooth',
                                      });
                                  }}
                                  className="mt-2 text-xs text-yellow-600 hover:text-yellow-700 font-semibold"
                                >
                                  Read More
                                </button>
                              </div>
                            </Popup>
                          )}
                        </Map>

                        {/* Map legend */}
                        <div className="absolute bottom-4 right-4 bg-white/90 p-2 rounded-lg shadow">
                          <div className="flex items-center space-x-2">
                            <LocationMarkerIcon className="h-5 w-5 text-green-500" />
                            <span className="text-xs text-gray-700">
                              Main Attraction
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 mt-1">
                            <LocationMarkerIcon className="h-5 w-5 text-yellow-500" />
                            <span className="text-xs text-gray-700">
                              Highlight Spots
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-gray-800 rounded-lg p-4 text-center text-gray-200">
                        Unable to load map
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Tours Section */}
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8 mt-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-200 sm:text-3xl">
              Available Tours
            </h2>
            <div className="mt-6 space-y-4">
              {attraction.tours && attraction.tours.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                  {attraction.tours.map((tour) => (
                    <div
                      key={tour._id}
                      className="bg-gray-800/50 p-6 rounded-lg"
                    >
                      <div className="aspect-w-3 aspect-h-2 mb-4">
                        <Image
                          src={tour.mainImage.url}
                          alt={tour.name}
                          layout="fill"
                          objectFit="cover"
                          className="rounded-lg"
                        />
                      </div>
                      <h3 className="text-lg font-medium text-gray-200 mb-2">
                        {tour.name}
                      </h3>
                      <p className="text-sm text-gray-400 mb-4">
                        {tour.summary}
                      </p>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                          <p className="text-xs text-gray-400">Duration</p>
                          <p className="text-sm text-gray-200">
                            {tour.duration} days
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Group Size</p>
                          <p className="text-sm text-gray-200">
                            Max {tour.maxGroupSize} people
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Difficulty</p>
                          <p className="text-sm text-gray-200 capitalize">
                            {tour.difficulty}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400">Rating</p>
                          <div className="flex items-center">
                            <SolidStarIcon className="h-4 w-4 text-yellow-600" />
                            <span className="text-sm text-gray-200 ml-1">
                              {tour.ratingsAverage} ({tour.ratingsQuantity})
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-gray-400">From</p>
                          <p className="text-lg font-bold text-gray-200">
                            ${tour.price}
                            {tour.priceDiscount && (
                              <span className="text-sm text-gray-400 line-through ml-2">
                                ${tour.price + tour.priceDiscount}
                              </span>
                            )}
                          </p>
                        </div>
                        <Link href={`/tours/${tour.slug}`}>
                          <a className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-black bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500">
                            View Details
                          </a>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gray-800/50 rounded-lg">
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
                </div>
              )}
            </div>
          </div>
          {/* Reviews Section */}
          <div
            key={`reviews-${attraction.id}`}
            className="max-w-2xl mt-10 mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8"
          >
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-200 sm:text-3xl">
              Reviews
            </h2>
            <div className="mt-6 space-y-4">
              {reviews.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
                  {reviews.map((review, index) => (
                    <div key={index} className="bg-gray-800/50 p-6 rounded-lg">
                      {/* Review content */}
                      <div className="sm:-ms-4 py-6 sm:px-4">
                        <blockquote className="relative">
                          <svg
                            className="absolute top-0 start-0 transform -translate-x-4 -translate-y-2 size-12 text-gray-200 dark:text-neutral-400"
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                          >
                            <path
                              d="M7.39762 10.3C7.39762 11.0733 7.14888 11.7 6.6514 12.18C6.15392 12.6333 5.52552 12.86 4.76621 12.86C3.84979 12.86 3.09047 12.5533 2.48825 11.94C1.91222 11.3266 1.62421 10.4467 1.62421 9.29999C1.62421 8.07332 1.96459 6.87332 2.64535 5.69999C3.35231 4.49999 4.33418 3.55332 5.59098 2.85999L6.4943 4.25999C5.81354 4.73999 5.26369 5.27332 4.84476 5.85999C4.45201 6.44666 4.19017 7.12666 4.05926 7.89999C4.29491 7.79332 4.56983 7.73999 4.88403 7.73999C5.61716 7.73999 6.21938 7.97999 6.69067 8.45999C7.16197 8.93999 7.39762 9.55333 7.39762 10.3ZM14.6242 10.3C14.6242 11.0733 14.3755 11.7 13.878 12.18C13.3805 12.6333 12.7521 12.86 11.9928 12.86C11.0764 12.86 10.3171 12.5533 9.71484 11.94C9.13881 11.3266 8.85079 10.4467 8.85079 9.29999C8.85079 8.07332 9.19117 6.87332 9.87194 5.69999C10.5789 4.49999 11.5608 3.55332 12.8176 2.85999L13.7209 4.25999C13.0401 4.73999 12.4903 5.27332 12.0713 5.85999C11.6786 6.44666 11.4168 7.12666 11.2858 7.89999C11.5215 7.79332 11.7964 7.73999 12.1106 7.73999C12.8437 7.73999 13.446 7.97999 13.9173 8.45999C14.3886 8.93999 14.6242 9.55333 14.6242 10.3Z"
                              fill="currentColor"
                            />
                          </svg>
                          <div className="relative z-10">
                            <p className="text-sm italic text-gray-800 dark:text-gray-200">
                              {review.review}
                            </p>
                          </div>
                          <div className="mt-2 flex items-center">
                            {[...Array(review.rating)].map((_, index) => (
                              <SolidStarIcon
                                key={`review-full-${index}`}
                                className="text-yellow-600 h-5 w-5 flex-shrink-0"
                                aria-hidden="true"
                              />
                            ))}
                            {[...Array(5 - review.rating)].map((_, index) => (
                              <OutlineStarIcon
                                key={`review-empty-${index}`}
                                className="text-yellow-50 h-5 w-5 flex-shrink-0"
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        </blockquote>
                        <footer className="mt-4">
                          <div className="flex items-center gap-x-2">
                            <Image
                              src={review.user.profile.photo.url}
                              alt={`${review.user.profile.personal_info.firstName} `}
                              width={40}
                              height={40}
                              loading="lazy"
                              className="rounded-full size-12"
                            />
                            <div className="grow">
                              <div className="text-sm font-semibold text-gray-800 dark:text-neutral-200">
                                {review.user.profile.personal_info.firstName}{' '}
                                {review.user.profile.personal_info.lastName}
                              </div>
                            </div>
                          </div>
                        </footer>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-200 text-center">No reviews yet.</p>
              )}
            </div>
            {/* Reviews */}
          </div>
          {/* Related Attractions */}
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8 mt-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-200 sm:text-3xl">
              Related {attraction.category}
            </h2>
            <div className="mt-10 space-y-4">
              {relatedAttractions.length > 0 ? (
                <div className="grid grid-cols-1 gap-y-4 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-8">
                  {relatedAttractions.map((relatedAttraction) => (
                    <Link
                      key={relatedAttraction.id}
                      href={`/attractions/${relatedAttraction.slug}`}
                      shallow={false} // to ensure full page refresh
                      className="group"
                    >
                      <div className="relative group hover:cursor-pointer">
                        <div className="aspect-h-3 aspect-w-4 overflow-hidden rounded-lg">
                          <Image
                            src={relatedAttraction.mainImage.url}
                            alt={relatedAttraction.attractionName}
                            layout="fill"
                            objectFit="cover"
                            className="image-hover"
                          />
                        </div>
                        <div className="mt-4 space-y-2">
                          <div className="lg:col-span-2  lg:pr-8">
                            <h1 className="text-sm font-semibold tracking-tight text-gray-200 ">
                              {relatedAttraction.attractionName}
                            </h1>
                            <div className="flex items-center mt-4">
                              <div className="flex items-center">
                                <span className="mr-3 text-xs font-medium text-gray-400 hover:text-yellow-200 border-r border-gray-200 pr-3">
                                  {relatedAttraction.category}{' '}
                                </span>
                                {[...Array(fullStars)].map((_, index) => (
                                  <SolidStarIcon
                                    key={`full-${index}`}
                                    className="text-yellow-600 h-4 w-4 flex-shrink-0"
                                    aria-hidden="true"
                                  />
                                ))}
                                {halfStars === 1 && (
                                  <OutlineStarIcon
                                    key="half"
                                    className="text-yellow-600 h-4 w-4 flex-shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                {[...Array(emptyStars)].map((_, index) => (
                                  <OutlineStarIcon
                                    key={`empty-${index}`}
                                    className="text-yellow-50 h-4 w-4 flex-shrink-0"
                                    aria-hidden="true"
                                  />
                                ))}
                              </div>
                              <p className="sr-only">
                                {relatedAttraction.ratingsAverage} out of 5
                                stars
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-gray-200 text-center">
                  No related attractions found.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default Attraction;
