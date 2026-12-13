import { useMemo } from 'react';
import Layout from '../../components/common/Layout/layout';
import Seo, { absoluteUrl, summarize } from '../../components/common/Seo';
import Breadcrumbs from '../../components/common/BreadCrumbs';
import SaveButton from '../../components/common/SaveButton';
import ShareButton from '../../components/common/ShareButton';
import TourDetailss from '../../components/tours/TourDetails';
import AttractionGallery from '../../components/attractions/AttractionGallery';
import TourHeader from '../../components/tours/TourHeader';
import Reviews from '../../components/attractions/Reviews/Review';
import ExperienceCard from '../../components/common/ExperienceCard';
import {
  loadAttractionById,
  loadTourBySlug,
  loadTours,
  loadToursForAttraction,
} from '../../lib/data';

export async function getStaticPaths() {
  const { tours } = await loadTours();
  const paths = tours.map((tour) => ({ params: { slug: tour.slug } }));

  return { paths, fallback: 'blocking' };
}

export async function getStaticProps({ params }) {
  const tour = await loadTourBySlug(params.slug);

  if (!tour) {
    return { notFound: true, revalidate: 60 };
  }

  // `attraction` is an ObjectId string today, but tolerate a populated object.
  const attractionId =
    tour.attraction && typeof tour.attraction === 'object'
      ? tour.attraction.id
      : tour.attraction;

  const [attraction, relatedTours] = await Promise.all([
    loadAttractionById(attractionId),
    loadToursForAttraction(attractionId, tour.id),
  ]);

  return {
    props: { tour, attraction, relatedTours },
    revalidate: 60,
  };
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
      <Seo
        title={tour.name}
        description={summarize(tour.summary || tour.description)}
        path={`/tours/${tour.slug}`}
        image={tour.mainImage?.url || '/images/og-image.jpg'}
        type="article"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: tour.name,
          description: summarize(tour.summary || tour.description, 300),
          url: absoluteUrl(`/tours/${tour.slug}`),
          image: tour.mainImage?.url ? [tour.mainImage.url] : undefined,
          offers:
            tour.priceDiscount != null || tour.price != null
              ? {
                  '@type': 'Offer',
                  price: tour.priceDiscount ?? tour.price,
                  priceCurrency: 'USD',
                  availability: 'https://schema.org/InStock',
                  url: absoluteUrl(`/tours/${tour.slug}`),
                }
              : undefined,
        }}
      />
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
          <div className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-end gap-2 px-4 sm:px-6 lg:max-w-7xl lg:px-8">
            <SaveButton
              item={{
                type: 'tour',
                id: tour.id,
                title: tour.name,
                subtitle: tour.category || '',
                url: `/tours/${tour.slug}`,
                image: tour.mainImage?.url || null,
              }}
            />
            <ShareButton title={tour.name} />
          </div>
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
