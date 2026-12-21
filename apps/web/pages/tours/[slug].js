import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getTourPricing } from '../../lib/pricing';
import { formatMajorAmount } from '@visit-zimbabwe/shared/money';
import BookingInquiryForm from '../../components/tours/BookingInquiryForm';
import BookingWidget from '../../components/tours/BookingWidget';
import PlaceCard from '../../components/common/PlaceCard';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import Layout from '../../components/common/Layout/layout';
import Seo, { absoluteUrl, summarize } from '../../components/common/Seo';
import Breadcrumbs from '../../components/common/BreadCrumbs';
import DetailSectionNav from '../../components/common/DetailSectionNav';
import SaveButton from '../../components/common/SaveButton';
import ShareButton from '../../components/common/ShareButton';
import TourDetailss from '../../components/tours/TourDetails';
import AttractionGallery from '../../components/attractions/AttractionGallery';
import TourHeader from '../../components/tours/TourHeader';
import ReviewsSection from '../../components/attractions/Reviews/ReviewsSection';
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
  const [ratingSummary, setRatingSummary] = useState({
    ratingsAverage: tour?.ratingsAverage || 0,
    ratingsQuantity: tour?.ratingsQuantity || 0,
  });

  useEffect(() => {
    setRatingSummary({
      ratingsAverage: tour?.ratingsAverage || 0,
      ratingsQuantity: tour?.ratingsQuantity || 0,
    });
  }, [tour?.id, tour?.ratingsAverage, tour?.ratingsQuantity]);

  if (!tour) {
    return (
      <Layout>
        <div className="pt-[72px] text-center">
          <div className="wrap py-32">
            <h1 className="text-2xl font-semibold text-ink">Tour not found</h1>
          </div>
        </div>
      </Layout>
    );
  }

  const pricing = getTourPricing(tour);
  const duration = Number(tour.duration);
  const hasStartDates = Array.isArray(tour.startDates) && tour.startDates.some(Boolean);
  const currency = tour.currency || 'USD';
  const priceLabel =
    formatMajorAmount(pricing.current ?? tour.price, currency) ||
    'Price on request';

  return (
    <Layout>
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

      <div className="pt-[72px] pb-24 lg:pb-0">
        <div className="wrap pt-6">
          <Breadcrumbs
            items={breadcrumbs.breadcrumbs}
            additionalItem={attraction}
            additionalItem2="Tours"
            currentName={tour.name}
          />
        </div>

        <div className="wrap mt-6">
          <AttractionGallery attraction={tour} />
        </div>

        <div className="wrap mt-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <TourHeader
              tour={{
                name: tour.name,
                location: tour.location,
                duration: tour.duration,
                ratingsAverage: ratingSummary.ratingsAverage,
                ratingsQuantity: ratingSummary.ratingsQuantity,
                reviews: tour.reviews,
                category: tour.category,
                maxGroupSize: tour.maxGroupSize,
              }}
            />
            <div className="flex shrink-0 gap-2">
              <SaveButton
                item={{
                  type: 'tour',
                  id: tour.id,
                  title: tour.name,
                  subtitle: tour.category || '',
                  url: `/tours/${tour.slug}`,
                  image: tour.mainImage?.url || null,
                }}
                className="px-3 sm:px-4"
              />
              <ShareButton title={tour.name} className="px-3 sm:px-4" />
            </div>
          </div>
        </div>

        <DetailSectionNav
          sections={[
            { id: 'overview', label: 'Overview' },
            ...(tour.locations?.length
              ? [{ id: 'itinerary', label: 'Itinerary' }]
              : []),
            { id: 'guides', label: 'Guide' },
            { id: 'meeting', label: 'Meeting point' },
            { id: 'booking', label: hasStartDates ? 'Reserve' : 'Enquire' },
            { id: 'reviews', label: 'Reviews' },
          ]}
          cta={{
            href: '#booking',
            regionLabel: 'Booking',
            label: hasStartDates ? 'Reserve a place' : 'Check availability',
            meta: priceLabel === 'Price on request'
              ? priceLabel
              : `From ${priceLabel} per person`,
            note: 'Pay online after reserving',
            tone: 'accent',
          }}
        />

        <div className="wrap mt-12 grid gap-14 pb-16 lg:grid-cols-[minmax(0,1fr)_356px] lg:gap-16">
          <TourDetailss tour={tour} />

          <aside>
            <div className="sticky top-24 rounded-2xl border border-[#ebe8e1] bg-white p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                From
              </p>
              <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl font-semibold tracking-[-0.04em] text-ink">
                  {formatMajorAmount(pricing.current ?? tour.price, currency) ||
                    'On request'}
                </span>
                <span className="text-sm text-ink-muted">per person</span>
                {pricing.hasDiscount && (
                  <span className="text-sm text-ink-muted line-through">
                    {formatMajorAmount(pricing.original, currency)}
                  </span>
                )}
              </p>

              <dl className="mt-5 space-y-3 border-t border-[#ebe8e1] pt-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Duration</dt>
                  <dd className="font-medium text-ink">
                    {duration} {duration === 1 ? 'day' : 'days'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Group size</dt>
                  <dd className="font-medium text-ink">
                    Max {tour.maxGroupSize || 'on request'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Difficulty</dt>
                  <dd className="font-medium capitalize text-ink">
                    {tour.difficulty || 'All levels'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-muted">Guide</dt>
                  <dd className="font-medium text-ink">
                    {tour.guides?.length ? 'Local expert' : 'Assigned on booking'}
                  </dd>
                </div>
              </dl>

              <a href="#booking" className="btn-accent mt-6 w-full">
                {hasStartDates ? 'Reserve a place' : 'Check availability'}
              </a>
              <p className="mt-3 text-center text-xs text-ink-muted">
                {hasStartDates
                  ? 'Pay online after reserving · Places held briefly'
                  : 'No payment taken · Email enquiry'}
              </p>

              <div className="mt-5 rounded-xl bg-[#f7f6f2] p-4">
                <p className="text-xs font-medium text-ink">Prefer to talk?</p>
                <p className="mt-1 text-xs leading-5 text-ink-muted">
                  Ask about dates, group sizes or accessibility and we will reply
                  by email.
                </p>
                <Link href="/contact" className="link-arrow mt-2 text-xs">
                  Contact the team
                  <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </div>

        <section id="booking" className="scroll-mt-36 border-t border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap grid gap-10 py-16 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
            {hasStartDates ? (
              <>
                <div>
                  <p className="eyebrow">Reserve</p>
                  <h2 className="display-sm mt-4 max-w-md">Reserve your place.</h2>
                  <p className="mt-4 max-w-md text-base leading-7 text-ink-soft">
                    Choose one of the published departures and reserve your
                    places. Our team will confirm the booking by email.
                  </p>
                  <ul className="mt-8 space-y-3 text-sm text-ink-soft">
                    <li className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />Real-time departure availability</li>
                    <li className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />Places held temporarily after you reserve</li>
                    <li className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />Secure online payment from your booking page</li>
                  </ul>
                </div>
                <div className="rounded-2xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
                  <h3 className="text-xl font-semibold tracking-[-0.02em]">
                    Reserve your place
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">{tour.name}</p>
                  <BookingWidget tour={tour} />
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="eyebrow">Enquire</p>
                  <h2 className="display-sm mt-4 max-w-md">Plan this experience.</h2>
                  <p className="mt-4 max-w-md text-base leading-7 text-ink-soft">
                    Tell us who is travelling and when. We&apos;ll check availability
                    with the operator and come back by email — usually within one
                    working day.
                  </p>
                  <ul className="mt-8 space-y-3 text-sm text-ink-soft">
                    <li className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />No booking or payment is created</li>
                    <li className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />Your details are not shared</li>
                    <li className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-accent" />A local operator replies directly</li>
                  </ul>
                </div>
                <div className="rounded-2xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
                  <h3 className="text-xl font-semibold tracking-[-0.02em]">
                    Check availability
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">{tour.name}</p>
                  <BookingInquiryForm tour={tour} />
                </div>
              </>
            )}
          </div>
        </section>

        <ReviewsSection
          key={`tour-reviews-${tour.id}`}
          target={{
            type: 'tour',
            id: tour.id,
            name: tour.name,
            slug: tour.slug,
          }}
          heading="What travellers say"
          emptyMessage={`No reviews yet for ${tour.name}.`}
          initialReviews={tour.reviews || []}
          initialRatingsAverage={tour.ratingsAverage}
          initialRatingsQuantity={tour.ratingsQuantity}
          onSummaryChange={setRatingSummary}
        />

        <section className="border-t border-[#ebe8e1] bg-[#fbfaf7]">
          <div className="wrap py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Keep exploring</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">
                  More experiences like this
                </h2>
              </div>
              <Link href="/tours" className="link-arrow">
                All tours
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8">
              {relatedTours.length > 0 ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedTours.slice(0, 3).map((relatedTour) => (
                    <PlaceCard
                      key={relatedTour.id}
                      href={`/tours/${relatedTour.slug}`}
                      image={relatedTour.mainImage?.url || relatedTour.images?.[0]?.url}
                      title={relatedTour.name}
                      badge={relatedTour.category}
                      rating={relatedTour.ratingsAverage}
                      reviews={relatedTour.ratingsQuantity}
                      meta={`${relatedTour.duration} ${
                        Number(relatedTour.duration) === 1 ? 'day' : 'days'
                      }`}
                      price={relatedTour.priceDiscount ?? relatedTour.price}
                      aspect="aspect-[4/3]"
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  More experiences in this region are coming soon.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}

export default TourDetails;
