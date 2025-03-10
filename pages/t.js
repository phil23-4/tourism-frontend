import Head from 'next/head';
import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useMemo } from 'react';
import { StarIcon as SolidStarIcon } from '@heroicons/react/solid';
import { StarIcon as OutlineStarIcon } from '@heroicons/react/outline';
import Layout from '../../components/common/Layout/layout';
import { Map, Marker, Popup } from 'react-map-gl/mapbox';
import Cookies from 'js-cookie';

import 'mapbox-gl/dist/mapbox-gl.css';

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

// Attraction component
function Attraction({ attraction, relatedAttractions }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [reviews, setReviews] = useState(attraction.reviews);
  const [newReview, setNewReview] = useState('');
  const [newRating, setNewRating] = useState(0);

  useEffect(() => {
    setLoggedIn(isUserLoggedIn());
  }, []);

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

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    // Add the new review to the reviews array
    const newReviewData = {
      review: newReview,
      rating: newRating,
      user: {
        profile: {
          photo: { url: '/path/to/default/photo.jpg' },
          personal_info: { firstName: 'Current', lastName: 'User' },
        },
      },
    };
    setReviews([...reviews, newReviewData]);
    setNewReview('');
    setNewRating(0);

    // Optionally, send the new review to the server
    try {
      const res = await fetch(
        `http://localhost:3000/v1/attractions/${attraction.id}/reviews`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${Cookies.get('jwt')}`,
          },
          body: JSON.stringify(newReviewData),
        }
      );

      if (!res.ok) {
        throw new Error('Failed to submit review');
      }
    } catch (error) {
      console.error('Error submitting review:', error);
    }
  };

  return (
    <Layout>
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
                className="h-full w-full transition duration-300 ease-in-out transform hover:scale-105"
                style={{
                  opacity: 1,
                  transition: 'opacity 0.3s ease, transform 0.3s ease',
                }}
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
                  className="transition duration-300 ease-in-out transform hover:scale-105"
                  style={{
                    opacity: 1,
                    transition: 'opacity 0.3s ease, transform 0.3s ease',
                  }}
                />
              </div>
              <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
                <Image
                  alt={attraction.attractionName}
                  src={attraction.images[1].url}
                  layout="fill"
                  objectFit="cover"
                  className="transition duration-300 ease-in-out transform hover:scale-105"
                  style={{
                    opacity: 1,
                    transition: 'opacity 0.3s ease, transform 0.3s ease',
                  }}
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
                className="transition duration-300 ease-in-out transform hover:scale-105"
                style={{
                  opacity: 1,
                  transition: 'opacity 0.3s ease, transform 0.3s ease',
                }}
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
                              <div className="mt-6">
                                <Map
                                  initialViewState={{
                                    longitude:
                                      attraction.location.coordinates[1],
                                    latitude:
                                      attraction.location.coordinates[0],
                                    zoom: 7,
                                  }}
                                  style={{
                                    width: '100%',
                                    height: 120,
                                  }}
                                  mapStyle="mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2"
                                  mapboxAccessToken={
                                    process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
                                  }
                                >
                                  <Marker
                                    longitude={highlight.coordinates[1]}
                                    latitude={highlight.coordinates[0]}
                                    color="red"
                                  />
                                </Map>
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
                    <Map
                      initialViewState={{
                        longitude: attraction.location.coordinates[1],
                        latitude: attraction.location.coordinates[0],
                        zoom: 12,
                      }}
                      style={{ width: '100%', height: 400, borderRadius: 10 }}
                      mapStyle="mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2"
                      mapboxAccessToken={
                        process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
                      }
                    >
                      <Marker
                        longitude={attraction.location.coordinates[1]}
                        latitude={attraction.location.coordinates[0]}
                        color="red"
                      />
                      <Popup
                        longitude={attraction.location.coordinates[1]}
                        latitude={attraction.location.coordinates[0]}
                        closeButton={true}
                        closeOnClick={false}
                        anchor="bottom"
                        offset={35}
                      >
                        <div>{attraction.location.name}</div>
                      </Popup>
                    </Map>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Reviews Section */}
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8">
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
                            className="absolute top-0 start-0 transform -translate-x-8 -translate-y-4 size-24 text-gray-200 dark:text-neutral-400"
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
                            <p className="text-sm italic text-gray-800 dark:text-white">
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
                      className="group cursor-pointer hover:cursor-crosshair"
                    >
                      <div className="relative">
                        <div className="aspect-h-3 aspect-w-4 overflow-hidden rounded-lg">
                          <Image
                            src={relatedAttraction.mainImage.url}
                            alt={relatedAttraction.attractionName}
                            layout="fill"
                            objectFit="cover"
                            className="transition duration-300 ease-in-out transform hover:scale-105"
                            style={{
                              opacity: 1,
                              transition:
                                'opacity 0.3s ease, transform 0.3s ease',
                            }}
                          />
                        </div>
                        <div className="mt-4 space-y-2">
                          <h3 className="text-sm font-medium text-gray-200">
                            {relatedAttraction.attractionName}
                          </h3>
                          <p className="text-xs text-gray-400">
                            {relatedAttraction.category}
                          </p>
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

const renderCheckbox = (section, option, optionIdx) => (
  <div key={option.value} className="flex items-center">
    <input
      id={`filter-${section.id}-${optionIdx}`}
      name={`${section.id}[]`}
      defaultValue={option.value}
      type="checkbox"
      defaultChecked={option.checked}
      ref={(el) =>
        checkboxRefs.current.set(`${section.id}-${option.value}`, el)
      }
      onChange={(e) =>
        handleFilterChange(section.id, option.value, e.target.checked)
      }
      className="h-4 w-4 border-gray-300 rounded text-indigo-600 focus:ring-indigo-500"
    />
    <label
      htmlFor={`filter-${section.id}-${optionIdx}`}
      className="ml-3 text-sm text-gray-600"
    >
      {option.label}
    </label>
  </div>
);

// Image grid
<div class="mx-auto mt-6 max-w-2xl sm:px-6 grid grid-flow-col grid-rows-2 grid-cols-3 gap-8 lg:max-w-7xl lg:grid-cols-3 lg:gap-x-8 lg:px-8">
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
  <div class="col-start-3 aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
    <Image
      alt={attraction.attractionName}
      src={attraction.images[0].url}
      layout="fill"
      objectFit="cover"
      className="image-hover"
    />{' '}
  </div>
  <div className="aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
    <Image
      alt={attraction.attractionName}
      src={attraction.images[1].url}
      layout="fill"
      objectFit="cover"
      className="image-hover"
    />{' '}
  </div>
  <div className="hidden lg:block aspect-h-5 aspect-w-4 lg:overflow-hidden lg:rounded-lg">
    <Image
      alt={attraction.attractionName}
      src={attraction.images[2].url}
      layout="fill"
      objectFit="cover"
      className="image-hover"
    />{' '}
  </div>
  <div class="row-start-1 col-start-2 col-span-2 aspect-h-2 aspect-w-3 overflow-hidden rounded-lg">
    <Image
      alt={attraction.attractionName}
      src={attraction.images[0].url}
      layout="fill"
      objectFit="cover"
      className="image-hover"
    />{' '}
  </div>
</div>;
