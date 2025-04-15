import Head from 'next/head';
import { useState, useEffect, useMemo } from 'react';
import Layout from '../../components/common/Layout/layout';
import Cookies from 'js-cookie';
import { useRouter } from 'next/router';

import 'mapbox-gl/dist/mapbox-gl.css';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import AttractionGallery from '../../components/attractions/AttractionGallery';
import AttractionHeader from '../../components/attractions/AttractionHeader';
import AttractionDetails from '../../components/attractions/Details/AttractionDetails';
import AttractionMap from '../../components/attractions/Map/AttractionMap';
import HighlightSpots from '../../components/attractions/HighlightSpots';
import Breadcrumbs from '../../components/common/BreadCrumbs';
import Tours from '../../components/attractions/Tours/Tour';
import Reviews from '../../components/attractions/Reviews/Review';
import Recommendations from '../../components/attractions/Recommend/Recommendations';

// Breadcrumbs data
const breadcrumbs = {
  breadcrumbs: [
    { id: 1, name: 'Home', href: '/' },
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

// Check if the user is logged in
function isUserLoggedIn() {
  const token = Cookies.get('jwt');
  return !!token;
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
    <Layout key={attraction.id} isTransparent={false}>
      <Head>
        <title>{attraction.attractionName} | Visit Zimbabwe</title>
        <meta name="description" content={attraction.description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content={attraction.attractionName} />
        <meta property="og:description" content={attraction.description} />
        <meta property="og:image" content={attraction.images[0].url} />
        <meta
          property="og:url"
          content={`https://visit-zimbabwe.com/attractions/${attraction.slug}`}
        />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Visit Zimbabwe" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={attraction.attractionName} />
        <meta name="twitter:description" content={attraction.description} />
        <meta name="twitter:image" content={attraction.images[0].url} />
        <meta name="twitter:site" content="@VisitZimbabwe" />
        <meta name="twitter:creator" content="@VisitZimbabwe" />
        <meta
          name="twitter:url"
          content={`https://visit-zimbabwe.com/attractions/${attraction.slug}`}
        />
        <link
          rel="canonical"
          href={`https://visit-zimbabwe.com/attractions/${attraction.slug}`}
        />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="theme-color" content="#000000" />
        <meta
          name="google-site-verification"
          content="your-google-site-verification-code"
        />
        <meta name="robots" content="index, follow" />
        <meta
          name="keywords"
          content="Zimbabwe, attractions, travel, tourism"
        />
        <meta name="author" content="Visit Zimbabwe" />
        <meta name="copyright" content="Visit Zimbabwe" />
        <meta name="language" content="English" />
        <meta name="rating" content="General" />
        <meta name="revisit-after" content="7 days" />
        <meta name="distribution" content="global" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Visit Zimbabwe" />
        <meta name="application-name" content="Visit Zimbabwe" />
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
        <div className="pt-24">
          <Breadcrumbs
            key={`breadcrumbs-${attraction.id}`}
            items={breadcrumbs.breadcrumbs}
            currentName={attraction.attractionName}
          />

          {/* Attraction Image gallery */}
          <AttractionGallery attraction={attraction} />

          {/* Attraction info */}
          <div className="max-w-2xl mx-auto pt-10 pb-16 px-4 sm:px-6 lg:max-w-7xl lg:pt-16 lg:pb-24 lg:px-8 lg:grid lg:grid-cols-3 lg:grid-rows-[auto,auto,1fr] lg:gap-x-8">
            <AttractionHeader attraction={attraction} />

            {/* Options */}
            <div className="mt-4 lg:mt-0 lg:row-span-3">
              <h2 className="sr-only">Attraction information</h2>
              <p className="text-3xl text-gray-200"></p>

              {/* Highlight Spots Section */}
              <div className="mt-10">
                <h3 className="text-sm font-medium text-white">
                  Highlight Spots
                </h3>
                <div className="mt-10">
                  <HighlightSpots spots={attraction.highlightSpots} />
                </div>
              </div>
            </div>

            {/* Attraction Details */}
            <div className="py-10 lg:pt-6 lg:pb-16 lg:col-start-1 lg:col-span-2 lg:border-r lg:border-gray-200 lg:pr-8">
              {/* Description and details */}
              <AttractionDetails description={attraction.description} />
              <div className="mt-4 lg:mt-10 lg:row-span-3">
                <h2 className="sr-only">Attraction information</h2>
                <p className="text-3xl text-gray-200"></p>
                <div className="">
                  <div className="mt-4">
                    {/* Map Section */}
                    {!mapError ? (
                      <AttractionMap
                        attraction={attraction}
                        viewState={viewState}
                        onViewStateChange={setViewState}
                        selectedSpot={selectedSpot}
                        onSpotSelect={setSelectedSpot}
                        onSpotClose={() => setSelectedSpot(null)}
                      />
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
            <Tours tours={attraction.tours} attraction={attraction} />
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
                <Reviews reviews={reviews} attraction={attraction} />
              ) : (
                <div className="text-center py-12 bg-gray-800/50 rounded-lg">
                  <p className="text-gray-200">
                    No reviews yet for{' '}
                    {attraction?.attractionName || 'this attraction'}.
                  </p>
                </div>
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
                <Recommendations
                  relatedAttractions={relatedAttractions}
                  attraction={attraction}
                />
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
