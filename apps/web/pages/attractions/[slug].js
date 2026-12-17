import Link from 'next/link';
import { useState, useEffect } from 'react';
import Layout from '../../components/common/Layout/layout';
import Seo, { absoluteUrl, summarize } from '../../components/common/Seo';
import { useRouter } from 'next/router';
import {
  loadAttraction,
  loadAttractionBySlug,
  loadRelatedAttractions,
} from '../../lib/data';

import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import AttractionGallery from '../../components/attractions/AttractionGallery';
import AttractionHeader from '../../components/attractions/AttractionHeader';
import AttractionDetails from '../../components/attractions/AttractionDetails';
import Breadcrumbs from '../../components/common/BreadCrumbs';
import DetailSectionNav from '../../components/common/DetailSectionNav';
import SaveButton from '../../components/common/SaveButton';
import ShareButton from '../../components/common/ShareButton';
import Tours from '../../components/attractions/Tours/Tour';
import ReviewsSection from '../../components/attractions/Reviews/ReviewsSection';
import Recommendations from '../../components/attractions/Recommend/Recommendations';
import PlaceCard from '../../components/common/PlaceCard';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';

// Breadcrumbs data
const breadcrumbs = {
  breadcrumbs: [
    { id: 1, name: 'Home', href: '/' },
    { id: 2, name: 'Attractions', href: '/attractions' },
  ],
};

export async function getStaticPaths() {
  const { attractions } = await loadAttraction();
  const paths = attractions.map((attraction) => ({
    params: { slug: attraction.slug },
  }));

  return { paths, fallback: 'blocking' };
}

export async function getStaticProps({ params }) {
  const attraction = await loadAttractionBySlug(params.slug);

  if (!attraction) {
    return { notFound: true, revalidate: 60 };
  }

  const relatedAttractions = await loadRelatedAttractions(
    attraction.category,
    attraction.id
  );

  return {
    props: { attraction, relatedAttractions },
    revalidate: 300,
  };
}

// Attraction component
function Attraction({ attraction, relatedAttractions }) {
  const router = useRouter();

  // State declarations
  const [isLoading, setIsLoading] = useState(false);
  const [ratingSummary, setRatingSummary] = useState({
    ratingsAverage: attraction?.ratingsAverage || 0,
    ratingsQuantity: attraction?.ratingsQuantity || 0,
  });

  useEffect(() => {
    setRatingSummary({
      ratingsAverage: attraction?.ratingsAverage || 0,
      ratingsQuantity: attraction?.ratingsQuantity || 0,
    });
  }, [attraction?.id, attraction?.ratingsAverage, attraction?.ratingsQuantity]);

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
        <Seo title="Attraction unavailable" noindex />
        <div className="mx-auto max-w-2xl px-5 pb-24 pt-40 text-center">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] text-ink">
            Attraction not available
          </h1>
          <p className="mt-3 text-ink-muted">
            We couldn&apos;t load this attraction right now. Please try again
            shortly.
          </p>
          <Link href="/attractions" className="btn-dark mt-6">
              Back to attractions
            </Link>
        </div>
      </Layout>
    );
  }

  const ogImage = attraction.images?.[0]?.url || attraction.mainImage?.url;

  return (
    <Layout key={attraction.id}>
      <Seo
        title={attraction.attractionName}
        description={summarize(attraction.description)}
        path={`/attractions/${attraction.slug}`}
        image={ogImage || '/images/og-image.jpg'}
        type="article"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'TouristAttraction',
          name: attraction.attractionName,
          description: summarize(attraction.description, 300),
          url: absoluteUrl(`/attractions/${attraction.slug}`),
          image: ogImage ? [ogImage] : undefined,
          address: attraction.destination?.name
            ? {
                '@type': 'PostalAddress',
                addressLocality: attraction.destination.name,
                addressCountry: 'ZW',
              }
            : undefined,
          geo: Array.isArray(attraction.location?.coordinates)
            ? {
                '@type': 'GeoCoordinates',
                longitude: attraction.location.coordinates[0],
                latitude: attraction.location.coordinates[1],
              }
            : undefined,
        }}
      />

      <div className="pt-[72px] pb-24 lg:pb-0">
        <div className="wrap pt-6">
          <Breadcrumbs
            key={`breadcrumbs-${attraction.id}`}
            items={breadcrumbs.breadcrumbs}
            currentName={attraction.attractionName}
          />
        </div>

        <div className="wrap mt-6">
          <AttractionGallery attraction={attraction} />
        </div>

        <div className="wrap mt-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <AttractionHeader
              attraction={{
                ...attraction,
                ratingsAverage: ratingSummary.ratingsAverage,
                ratingsQuantity: ratingSummary.ratingsQuantity,
              }}
            />
            <div className="flex shrink-0 gap-2">
              <SaveButton
                item={{
                  type: 'attraction',
                  id: attraction.id,
                  title: attraction.attractionName,
                  subtitle: attraction.category || '',
                  url: `/attractions/${attraction.slug}`,
                  image: attraction.mainImage?.url || null,
                }}
                className="px-3 sm:px-4"
              />
              <ShareButton title={attraction.attractionName} className="px-3 sm:px-4" />
            </div>
          </div>
        </div>

        <DetailSectionNav
          sections={[
            { id: 'about', label: 'Overview' },
            ...(attraction.highlightSpots?.length
              ? [{ id: 'highlights', label: 'Highlights' }]
              : []),
            { id: 'location', label: 'Location' },
            ...(attraction.tours?.length
              ? [{ id: 'tours', label: 'Tours' }]
              : []),
            { id: 'reviews', label: 'Reviews' },
          ]}
          cta={
            attraction.tours?.length
              ? {
                  href: '#tours',
                  regionLabel: 'Plan your visit',
                  label: 'See experiences here',
                  meta: 'Tours at this place',
                  note: 'Local advice · No booking fees',
                  tone: 'dark',
                }
              : {
                  href: '/contact',
                  regionLabel: 'Plan your visit',
                  label: 'Plan a visit',
                  meta: 'Entry fees vary by site',
                  note: 'Local advice · No booking fees',
                  tone: 'dark',
                }
          }
        />

        <div className="wrap mt-12 grid gap-14 pb-16 lg:grid-cols-[minmax(0,1fr)_356px] lg:gap-16">
          <AttractionDetails key={attraction.id} attraction={attraction} />

          <aside>
            <div className="sticky top-24 rounded-2xl border border-[#ebe8e1] bg-white p-6">
              <p className="eyebrow">Plan your visit</p>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
                Make it part of your trip.
              </p>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                Entry fees, opening times and access vary by site. Our team and
                local operators can confirm the details for your dates.
              </p>

              <dl className="mt-5 space-y-3 border-t border-[#ebe8e1] pt-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Region</dt>
                  <dd className="text-right font-medium text-ink">
                    {attraction.destination?.name || 'Zimbabwe'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Type</dt>
                  <dd className="text-right font-medium text-ink">
                    {attraction.category}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Rating</dt>
                  <dd className="text-right font-medium text-ink">
                    {ratingSummary.ratingsAverage
                      ? `${Number(ratingSummary.ratingsAverage).toFixed(1)} / 5`
                      : 'New'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Entry</dt>
                  <dd className="text-right font-medium text-ink">
                    Confirm with operator
                  </dd>
                </div>
              </dl>

              <div className="mt-6 space-y-2">
                {(attraction.tours?.length || 0) > 0 ? (
                  <Link href="#tours" className="btn-dark w-full">
                    See experiences here
                  </Link>
                ) : (
                  <Link href="/contact" className="btn-dark w-full">
                    Plan a visit
                  </Link>
                )}
                <Link href="/contact" className="btn-outline w-full">
                  Ask a question
                </Link>
              </div>
              <p className="mt-4 text-center text-xs text-ink-muted">
                Local advice · No booking fees
              </p>
            </div>
          </aside>
        </div>

        <ReviewsSection
          key={`attraction-reviews-${attraction.id}`}
          target={{
            type: 'attraction',
            id: attraction.id,
            name: attraction.attractionName,
            slug: attraction.slug,
          }}
          heading="What visitors say"
          emptyMessage={`No reviews yet for ${attraction.attractionName}.`}
          initialReviews={attraction.reviews || []}
          initialRatingsAverage={attraction.ratingsAverage}
          initialRatingsQuantity={attraction.ratingsQuantity}
          onSummaryChange={setRatingSummary}
        />

        <section className="border-t border-[#ebe8e1] bg-[#fbfaf7]">
          <div className="wrap py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Keep exploring</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">
                  More {attraction.category?.toLowerCase() || 'places'} to see
                </h2>
              </div>
              <Link href="/attractions" className="link-arrow">
                All attractions
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8">
              {relatedAttractions.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
                  {relatedAttractions.slice(0, 4).map((relatedAttraction) => (
                    <PlaceCard
                      key={relatedAttraction.id}
                      href={`/attractions/${relatedAttraction.slug}`}
                      image={relatedAttraction.mainImage?.url}
                      title={relatedAttraction.attractionName}
                      badge={relatedAttraction.category}
                      rating={relatedAttraction.ratingsAverage}
                      reviews={relatedAttraction.ratingsQuantity}
                      meta={relatedAttraction.destination?.name}
                      aspect="aspect-[4/3]"
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  No related attractions found yet.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
export default Attraction;
