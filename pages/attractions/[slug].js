import Head from 'next/head';
import Link from 'next/link';
import { useState, useEffect, useMemo } from 'react';
import Layout from '../../components/common/Layout/layout';
import { useRouter } from 'next/router';
import { apiUrl } from '../../lib/api';
import { getCookie } from '../../lib/cookies';

import 'mapbox-gl/dist/mapbox-gl.css';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import AttractionGallery from '../../components/attractions/AttractionGallery';
import AttractionHeader from '../../components/attractions/AttractionHeader';
import AttractionDetails from '../../components/attractions/AttractionDetails';
import Breadcrumbs from '../../components/common/BreadCrumbs';
import Tours from '../../components/attractions/Tours/Tour';
import Reviews from '../../components/attractions/Reviews/Review';
import Recommendations from '../../components/attractions/Recommend/Recommendations';
import ImageOverlayCard from '../../components/home/cards/ImageOverlayCard';

// Breadcrumbs data
const breadcrumbs = {
  breadcrumbs: [
    { id: 1, name: 'Home', href: '/' },
    { id: 2, name: 'Attractions', href: '/attractions' },
  ],
};

// Shared API origin — see lib/api.js for the env normalisation.

// Fetch paths for static generation
export async function getStaticPaths() {
  try {
    const url = apiUrl('/v1/attractions?limit=100');
    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`Attractions request failed: ${res.status} for ${url}`);
    }

    const data = await res.json();
    const paths = (data.attractions?.results || []).map((attraction) => ({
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
    const url = apiUrl(
      `/v1/attractions/attraction/${encodeURIComponent(params.slug)}`
    );
    const res = await fetch(url);

    if (res.status === 404) {
      return { notFound: true, revalidate: 60 };
    }

    if (!res.ok) {
      throw new Error(`Attraction request failed: ${res.status} for ${url}`);
    }

    const data = await res.json();
    const attraction = data?.attraction;

    if (!attraction) {
      return { notFound: true, revalidate: 60 };
    }

    let relatedAttractions = [];

    if (attraction.category) {
      const query = new URLSearchParams({
        category: attraction.category,
        limit: '4',
        sortBy: 'ratingsAverage:desc',
      });
      const relatedRes = await fetch(apiUrl(`/v1/attractions?${query}`));

      if (relatedRes.ok) {
        const relatedData = await relatedRes.json();
        relatedAttractions = (relatedData.attractions?.results || []).filter(
          (relatedAttraction) => relatedAttraction.id !== attraction.id
        );
      }
    }

    return {
      props: {
        attraction,
        relatedAttractions,
      },
      revalidate: 300,
    };
  } catch (error) {
    console.error('Failed to fetch attraction data:', error);
    // Do not fail the request (and return 500) when the API is asleep; render a
    // friendly placeholder and retry shortly instead.
    return {
      props: { attraction: null, relatedAttractions: [] },
      revalidate: 30,
    };
  }
}

// Check if the user is logged in
function isUserLoggedIn() {
  const token = getCookie('jwt');
  return !!token;
}

// Attraction component
function Attraction({ attraction, relatedAttractions }) {
  const router = useRouter();

  // State declarations
  const [isLoading, setIsLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  // Memoized values

  // const reviews = useMemo(() => attraction.reviews, [attraction.reviews]);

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



  // Loading state check
  if (isLoading) {
    return (
      <Layout>
        <LoadingSpinner />
      </Layout>
    );
  }

  if (!attraction) {
    return (
      <Layout isTransparent={false}>
        <Head>
          <title>Attraction unavailable | Visit Zimbabwe</title>
        </Head>
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <h1 className="text-2xl font-bold text-gray-200">
            Attraction not available
          </h1>
          <p className="mt-3 text-gray-400">
            We couldn&apos;t load this attraction right now. Please try again
            shortly.
          </p>
          <Link href="/attractions">
            <a className="mt-6 inline-flex items-center px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-black font-medium rounded-lg">
              Back to attractions
            </a>
          </Link>
        </div>
      </Layout>
    );
  }

  const ogImage = attraction.images?.[0]?.url || attraction.mainImage?.url;

  return (
    <Layout key={attraction.id} isTransparent={false}>
      <Head>
        <title>{attraction.attractionName} | Visit Zimbabwe</title>
        <meta name="description" content={attraction.description} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta property="og:title" content={attraction.attractionName} />
        <meta property="og:description" content={attraction.description} />
        {ogImage && <meta property="og:image" content={ogImage} />}
        <meta
          property="og:url"
          content={`https://visit-zimbabwe.com/attractions/${attraction.slug}`}
        />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Visit Zimbabwe" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={attraction.attractionName} />
        <meta name="twitter:description" content={attraction.description} />
        {ogImage && <meta name="twitter:image" content={ogImage} />}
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
        <div className="max-w-2xl lg:max-w-7xl mt-12 mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Breadcrumbs
            key={`breadcrumbs-${attraction.id}`}
            items={breadcrumbs.breadcrumbs}
            currentName={attraction.attractionName}
          />
          {/* Attraction Header */}
          <AttractionHeader attraction={attraction} />
          {/* Attraction Image gallery */}
          <AttractionGallery attraction={attraction} />
          {/* Attraction info */}
          <AttractionDetails key={attraction.id} attraction={attraction} />


          {/* Reviews Section */}
          <div
            key={`reviews-${attraction.id}`}
            className="max-w-2xl mt-10 mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8 border-y border-t pt-12 pb-24 border-gray-700"
          >
            <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-gray-300 pb-12">
              Tourist Reviews
            </h2>
            {(attraction.reviews?.length || 0) > 0 ? (
              <Reviews reviews={attraction.reviews} attraction={attraction} />
            ) : (
              <div className="text-center py-12 bg-gray-800/50 rounded-lg">
                <p className="text-gray-200">
                  No reviews yet for {attraction?.name || 'this attraction'}.
                </p>
              </div>
            )}

            {/* Reviews */}
          </div>
          {/* Related Attractions */}
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8 mt-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-200 sm:text-3xl">
              Related {attraction.category}
            </h2>
            <div className="mt-10 space-y-4">
              {relatedAttractions.length > 0 ? (
                <div className='grid grid-cols-1 lg:grid-cols-4 gap-4'>
                  {relatedAttractions.map((relatedAttraction, index) => (
                    <ImageOverlayCard key={relatedAttraction.id} item={{ attractionName: relatedAttraction.attractionName, image: relatedAttraction.mainImage?.url || '/images/hero.svg', description: relatedAttraction.summary, href: `/attractions/${relatedAttraction.slug}` }} tag={relatedAttraction.category} index={index} />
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
