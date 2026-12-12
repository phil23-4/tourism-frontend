import Head from 'next/head';
import { useMemo } from 'react';
import Layout from '../../components/common/Layout/layout';
import 'mapbox-gl/dist/mapbox-gl.css';
import Breadcrumbs from '../../components/common/BreadCrumbs';
import TourDetailss from '../../components/tours/TourDetails';
import AttractionGallery from '../../components/attractions/AttractionGallery';
import TourHeader from '../../components/tours/TourHeader';
import Reviews from '../../components/attractions/Reviews/Review';
import ExperienceCard from '../../components/common/ExperienceCard';
import { apiUrl } from '../../lib/api';

// Shared API origin — see lib/api.js for the env normalisation.

// Fetch tour paths for static generation
export async function getStaticPaths() {
  try {
    const url = apiUrl('/v1/tours?limit=100');
    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`Tours request failed: ${res.status} for ${url}`);
    }

    const data = await res.json();
    const paths = (data.tour?.results || []).map((tour) => ({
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
    const url = apiUrl(`/v1/tours/tour/${encodeURIComponent(params.slug)}`);
    const res = await fetch(url);

    if (res.status === 404) {
      return { notFound: true, revalidate: 60 };
    }

    if (!res.ok) {
      throw new Error(`Tour request failed: ${res.status} for ${url}`);
    }

    const data = await res.json();
    const tour = data?.tour;

    if (!tour) {
      return { notFound: true, revalidate: 60 };
    }

    // `attraction` is an ObjectId string today, but tolerate a populated object.
    const attractionId =
      tour.attraction && typeof tour.attraction === 'object'
        ? tour.attraction.id
        : tour.attraction;

    let relatedTours = [];

    if (attractionId) {
      const relatedRes = await fetch(
        apiUrl(
          `/v1/tours?attraction=${encodeURIComponent(
            attractionId
          )}&sortBy=price:asc`
        )
      );

      if (relatedRes.ok) {
        const relatedData = await relatedRes.json();
        relatedTours = (relatedData.tour?.results || []).filter(
          (relatedTour) => relatedTour.id !== tour.id
        );
      }
    }

    // Fetch attraction data if tour has an attraction
    let attraction = null;

    if (attractionId) {
      const attractionRes = await fetch(
        apiUrl(`/v1/attractions/${encodeURIComponent(attractionId)}`)
      );

      if (attractionRes.ok) {
        const attractionData = await attractionRes.json();
        attraction = attractionData.attraction || null;
      }
    }

    return {
      props: {
        tour,
        attraction,
        relatedTours,
      },
      revalidate: 60,
    };
  } catch (error) {
    console.error('Failed to fetch tour data:', error);
    return { props: { tour: null, attraction: null, relatedTours: [] } };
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
function TourDetails({ tour, attraction, relatedTours }) {

  // const reviews = useMemo(() => tour.reviews, [tour.reviews]);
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
      <div className='relative isolate overflow-hidden lg:overflow-visible lg:px-0'>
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
            items={breadcrumbs.breadcrumbs}
            additionalItem={attraction}
            additionalItem2="Tours"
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
          <AttractionGallery attraction={tour} />
          <TourDetailss tour={tour} />

          <div
            key={`reviews-${tour.id}`}
            className="max-w-2xl mt-10 mx-auto px-4 sm:px-6 lg:max-w-7xl lg:px-8 border-y border-t pt-12 pb-24 border-gray-700"
          >
            <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-gray-300 pb-12">
              Tourist Reviews
            </h2>
            {(tour.reviews?.length || 0) > 0 ? (
              <Reviews reviews={tour.reviews} attraction={tour} />
            ) : (
              <div className="text-center py-12 bg-gray-800/50 rounded-lg">
                <p className="text-gray-200">
                  No reviews yet for {tour?.name || 'this tour'}.
                </p>
              </div>
            )}

            {/* Reviews */}
          </div>
          <div
            key={`reviews-${tour.id}`}
            className="border-b  pt-6 pb-24 mt-6 border-gray-700"
          >
            <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-gray-300 pb-12">
              Related Tours
            </h2>

            {/* Related Tours */}

            {relatedTours.length > 0 ? (<div className='grid grid-col-1 lg:grid-cols-3 gap-6'> {relatedTours.map((tour, index) => (
              <ExperienceCard index={index} experience={tour} key={tour.id} />
            ))}
            </div>) : (<div className="text-center py-12 bg-gray-800/50 rounded-lg">
              <p className="text-gray-200">
                No related tours for {tour?.name || 'this tour'}.
              </p>
            </div>)}

          </div>
        </div>
      </div>
    </Layout>
  );
}

export default TourDetails;
