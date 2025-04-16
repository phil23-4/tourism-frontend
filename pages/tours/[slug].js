import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useMemo } from 'react';
import { StarIcon as SolidStarIcon } from '@heroicons/react/solid';
import Layout from '../../components/common/Layout/layout';
import Map, { Marker, Popup } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import Breadcrumbs from '../../components/common/BreadCrumbs';
import TourDetailss from '../../components/tours/TourDetails';
import AttractionGallery from '../../components/attractions/AttractionGallery';
import TourHeader from '../../components/tours/TourHeader';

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
    { id: 1, name: 'Home', href: '/' },
    { id: 2, name: 'Attractions', href: '/attractions' },
  ],
};

// Update TourDetails component props and breadcrumbs usage
function TourDetails({ tour, attraction }) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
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
    <Layout isTransparent>
      <Head>
        <title>{tour.name} | Visit Zimbabwe</title>
      </Head>

      <div className="max-w-2xl lg:max-w-7xl mt-12 mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Breadcrumbs
          items={breadcrumbs.breadcrumbs}
          additionalItem={attraction}
          currentName={tour.name}
        />

        <TourHeader
          tour={{
            name: tour.name,
            location: tour.location,
            duration: tour.duration,
            ratingsAverage: tour.ratingsAverage,
            reviews: tour.reviews,
          }}
        />

        {/* Tour locations */}
        {/* <div className="mt-16">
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
        </div> */}

        <AttractionGallery attraction={tour} />
        <TourDetailss tour={tour} />
      </div>
    </Layout>
  );
}

export default TourDetails;
