import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useMemo } from 'react';
import { StarIcon as SolidStarIcon } from '@heroicons/react/solid';
import Layout from '../../components/common/Layout/layout';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';

// Fetch tour paths for static generation
export async function getStaticPaths() {
  try {
    const res = await fetch('http://localhost:3000/v1/tours');
    const tours = await res.json();
    const paths = tours.tours.results.map((tour) => ({
      params: { slug: tour.slug },
    }));
    return { paths, fallback: 'blocking' };
  } catch (error) {
    console.error('Failed to fetch tours:', error);
    return { paths: [], fallback: 'blocking' };
  }
}

// Update getStaticProps to include attraction data
export async function getStaticProps({ params }) {
  try {
    const res = await fetch(
      `http://localhost:3000/v1/tours/tour/${params.slug}`
    );
    const data = await res.json();

    // Fetch attraction data if tour has an attraction
    let attraction = null;
    if (data.tour.attraction) {
      const attractionRes = await fetch(
        `http://localhost:3000/v1/attractions/${data.tour.attraction}`
      );
      const attractionData = await attractionRes.json();
      attraction = attractionData.attraction;
    }

    return {
      props: {
        tour: data.tour,
        attraction,
      },
      revalidate: 60,
    };
  } catch (error) {
    console.error('Failed to fetch tour data:', error);
    return { props: { tour: null, attraction: null } };
  }
}

// Update breadcrumbs data
const breadcrumbs = {
  breadcrumbs: [
    { id: 1, name: 'Tourism', href: '/tourism' },
    { id: 2, name: 'Attractions', href: '/attractions' },
  ],
};

// Update Breadcrumbs component to include attraction
function Breadcrumbs({ breadcrumbs, tourName, attraction }) {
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
        {attraction && (
          <li>
            <div className="flex items-center">
              <Link href={`/attractions/${attraction.slug}`}>
                <a className="mr-2 text-sm font-medium text-gray-200">
                  {attraction.attractionName}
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
        )}
        <li className="text-sm">
          <span className="font-medium text-gray-500" aria-current="page">
            {tourName}
          </span>
        </li>
      </ol>
    </nav>
  );
}

// Update TourDetails component props and breadcrumbs usage
function TourDetails({ tour, attraction }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedLocation, setSelectedLocation] = useState(null);

  const fullStars = useMemo(
    () => Math.floor(tour.ratingsAverage),
    [tour.ratingsAverage]
  );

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

  if (!tour) {
    return (
      <Layout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-200">Tour not found</h1>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Head>
        <title>{tour.name} | Visit Zimbabwe</title>
      </Head>

      <div className="max-w-2xl lg:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Breadcrumbs
          breadcrumbs={breadcrumbs.breadcrumbs}
          tourName={tour.name}
          attraction={attraction}
        />
        <div className="lg:grid lg:grid-cols-2 lg:gap-x-8 mt-6">
          {/* Image gallery */}
          <div className="relative">
            <div className="aspect-w-3 aspect-h-2 rounded-lg overflow-hidden">
              <Image
                src={tour.images[currentImageIndex].url}
                alt={tour.name}
                layout="fill"
                objectFit="cover"
                className="w-full h-full object-center object-cover"
              />
            </div>
            <div className="mt-4 grid grid-cols-4 gap-4">
              {tour.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`aspect-w-3 aspect-h-2 rounded-lg overflow-hidden ${
                    currentImageIndex === index
                      ? 'ring-2 ring-yellow-500'
                      : 'ring-1 ring-gray-700'
                  }`}
                >
                  <Image
                    src={image.url}
                    alt={`Tour image ${index + 1}`}
                    layout="fill"
                    objectFit="cover"
                    className="w-full h-full object-center object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Tour info */}
          <div className="mt-10 lg:mt-0 lg:ml-8">
            <h1 className="text-3xl font-bold text-gray-200">{tour.name}</h1>

            <div className="mt-4 flex items-center">
              <div className="flex items-center">
                {[...Array(fullStars)].map((_, index) => (
                  <SolidStarIcon
                    key={index}
                    className="h-5 w-5 text-yellow-600"
                  />
                ))}
              </div>
              <p className="ml-2 text-sm text-gray-400">
                {tour.ratingsQuantity} reviews
              </p>
            </div>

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

            <div className="mt-8">
              <h3 className="text-lg font-medium text-gray-200">Summary</h3>
              <p className="mt-2 text-gray-400">{tour.summary}</p>
            </div>

            <div className="mt-8">
              <h3 className="text-lg font-medium text-gray-200">Description</h3>
              <div className="mt-2 prose prose-gray prose-lg text-gray-400">
                {tour.description}
              </div>
            </div>

            <button className="mt-8 w-full bg-yellow-600 hover:bg-yellow-700 text-black py-3 px-8 rounded-md font-medium">
              Book Now
            </button>
          </div>
        </div>

        {/* Tour locations */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-200">Tour Locations</h2>
          <div className="mt-6 grid grid-cols-1 gap-y-6 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3">
            {tour.locations.map((location, index) => (
              <div
                key={index}
                className="bg-gray-800/50 rounded-lg overflow-hidden"
              >
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-200">
                    Day {location.day}
                  </h3>
                  <p className="mt-1 text-gray-400">{location.description}</p>
                  <p className="mt-2 text-sm text-gray-500">
                    {location.address}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Map section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-200">Map</h2>
          <div className="mt-6">
            <Map
              initialViewState={{
                longitude: tour.locations[0].coordinates[0],
                latitude: tour.locations[0].coordinates[1],
                zoom: 12,
              }}
              style={{ width: '100%', height: 400 }}
              mapStyle="mapbox://styles/philfrancis-map/cm7pdfg9d005h01s85m6x2sq2"
              mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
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
      </div>
    </Layout>
  );
}

export default TourDetails;
