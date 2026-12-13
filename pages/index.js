import Link from 'next/link';
import Image from 'next/image';
import Layout from '../components/common/Layout/layout';
import Seo, { SITE_URL } from '../components/common/Seo';
import HeroSearch from '../components/home/HeroSearch';
import InvestmentSection from '../components/home/InvestmentSection';
import MeetingSection from '../components/home/MeetingSection';
import NewsletterSection from '../components/home/NewsletterSection';
import PlaceCard from '../components/common/PlaceCard';
import { loadDestinations, loadTours } from '../lib/data';
import {
  ArrowUpRightIcon,
  ChatBubbleLeftRightIcon,
  GlobeAltIcon,
  MapPinIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';

const HERO_IMAGE = '/images/home/hero.jpg';

const promises = [
  {
    icon: MapPinIcon,
    title: 'Local knowledge',
    text: 'Guides and operators who live where you are going.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Book direct',
    text: 'Enquire with the people running the experience — no middleman.',
  },
  {
    icon: GlobeAltIcon,
    title: 'Every region',
    text: 'From the Zambezi to the Eastern Highlands and beyond.',
  },
  {
    icon: ChatBubbleLeftRightIcon,
    title: 'Real answers',
    text: 'Questions about visas, seasons or access? Talk to a person.',
  },
];

function SectionHead({ eyebrow, title, description, href, linkLabel }) {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display-sm mt-4">{title}</h2>
        {description ? (
          <p className="mt-4 max-w-xl text-base leading-7 text-ink-soft">{description}</p>
        ) : null}
      </div>
      {href && linkLabel ? (
        <Link href={href} className="link-arrow shrink-0">
          {linkLabel}
          <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

function tourImage(tour) {
  return (
    tour.mainImage?.url ||
    tour.images?.find((image) => image?.url)?.url ||
    '/images/hero.svg'
  );
}

export async function getStaticProps() {
  const [destinations, toursData] = await Promise.all([
    loadDestinations(),
    loadTours(),
  ]);

  return {
    props: {
      destinations,
      featuredTours: (toursData.tours || []).slice(0, 3),
    },
    revalidate: 3600,
  };
}

export default function Home({ destinations = [], featuredTours = [] }) {
  const places = destinations.slice(0, 6);
  const greatZimbabwe =
    destinations.find((destination) => /great zimbabwe/i.test(destination.name)) || null;
  const editorialImage = '/images/home/savannah.jpg';

  return (
    <Layout isTransparent>
      <Seo
        description="Discover Zimbabwe's hidden treasures - from the majestic Victoria Falls to stunning safaris, rich cultural heritage, and thrilling adventures. Plan your perfect African journey today!"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Visit Zimbabwe',
          url: SITE_URL,
          description:
            "Discover Zimbabwe's natural wonders, rich culture and unforgettable experiences.",
        }}
      />

      <main>
        {/* Hero */}
        <section className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-ink">
          <div className="absolute inset-0 z-0">
            <Image
              src={HERO_IMAGE}
              alt="An acacia tree on the Zimbabwean savannah at sunset"
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/65"
              aria-hidden="true"
            />
            <div
              className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/55 to-transparent"
              aria-hidden="true"
            />
          </div>

          <div className="wrap relative z-10 flex flex-1 flex-col items-center justify-center pb-10 pt-32 text-center text-white">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/90 backdrop-blur-md">
              <SparklesIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Zimbabwe, booked direct
            </p>
            <h1 className="display mt-7 max-w-5xl text-white">Find your wild place.</h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
              Waterfalls, wildlife and wide-open spaces — discovered with the
              people who know them best.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/tours" className="btn-white">
                Explore experiences
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="btn border border-white/35 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
              >
                Plan your trip
              </Link>
            </div>
          </div>

          <div className="wrap relative z-10 pb-6 sm:pb-10">
            <HeroSearch destinations={destinations} />
          </div>
        </section>

        {/* Promise strip */}
        <section className="border-b border-[#ebe8e1] bg-white">
          <div className="wrap grid grid-cols-1 gap-px py-2 sm:grid-cols-2 lg:grid-cols-4">
            {promises.map((promise) => {
              const Icon = promise.icon;
              return (
                <div
                  key={promise.title}
                  className="flex items-start gap-4 px-1 py-6 sm:px-4 lg:px-6 lg:py-8"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3f1eb] text-ink">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink">{promise.title}</p>
                    <p className="mt-1 text-[0.8125rem] leading-5 text-ink-muted">
                      {promise.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Places */}
        <section className="section">
          <div className="wrap">
            <SectionHead
              eyebrow="Where to go"
              title="Places worth the journey."
              description="Six corners of Zimbabwe to start with — each one a different kind of quiet."
              href="/attractions"
              linkLabel="All attractions"
            />

            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-4">
              {places.map((place, index) => (
                <PlaceCard
                  key={place.id}
                  href={`/attractions?region=${place.id}`}
                  image={place.cover?.url}
                  title={place.name}
                  badge="Destination"
                  rating={null}
                  meta={place.summary}
                  aspect="aspect-[4/5]"
                  priority={index < 2}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Experiences */}
        {featuredTours.length > 0 && (
          <section className="section border-t border-[#ebe8e1]">
            <div className="wrap">
              <SectionHead
                eyebrow="What to do"
                title="Signature experiences."
                description="Small-group safaris, river days and city walks led by Zimbabwean guides."
                href="/tours"
                linkLabel="All tours"
              />

              <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {featuredTours.map((tour) => (
                  <PlaceCard
                    key={tour.id}
                    href={`/tours/${tour.slug}`}
                    image={tourImage(tour)}
                    title={tour.name}
                    badge={tour.category || 'Experience'}
                    rating={tour.ratingsAverage}
                    reviews={tour.ratingsQuantity}
                    meta={`${tour.duration} ${Number(tour.duration) === 1 ? 'day' : 'days'}${
                      tour.maxGroupSize ? ` · Max ${tour.maxGroupSize}` : ''
                    }`}
                    price={tour.priceDiscount ?? tour.price}
                    aspect="aspect-[4/3]"
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Editorial split */}
        <section className="section surface-warm">
          <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <div className="relative">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-[#e7e2d7] sm:aspect-[5/4] lg:aspect-[4/5]">
                <Image
                  src={editorialImage}
                  alt="A giraffe crossing the savannah in golden light"
                  fill
                  sizes="(max-width: 1024px) 90vw, 45vw"
                  className="object-cover"
                />
              </div>
              <div className="absolute bottom-5 left-5 right-5 rounded-2xl bg-white/95 p-5 shadow-soft backdrop-blur-md sm:right-auto sm:max-w-[280px]">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Wild places
                </p>
                <p className="mt-2 text-[1.05rem] font-medium leading-6 text-ink">
                  Hwange at dusk — when the herds come down to the pans.
                </p>
                <Link
                  href="/attractions/hwange-main-camp"
                  className="link-arrow mt-3"
                >
                  Explore Hwange
                  <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div>
              <p className="eyebrow">A different pace</p>
              <h2 className="display-sm mt-4 max-w-xl">
                Zimbabwe, beyond the guidebook.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-ink-soft">
                The country is bigger than its headline falls. Walk a granite
                plateau at dawn, drift down the Zambezi in silence, eat sadza
                with a family in the Eastern Highlands. Our guides open doors
                that a search engine cannot.
              </p>

              <ul className="mt-8 max-w-lg space-y-4 border-t border-black/10 pt-8">
                {[
                  'Curated routes, not crowded checklists',
                  'Direct contact with local operators',
                  'Seasonal advice from people on the ground',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-[0.9375rem] text-ink-soft">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/about" className="btn-dark">
                  About Visit Zimbabwe
                  <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/getting-here" className="btn-outline">
                  Plan your route
                </Link>
              </div>
            </div>
          </div>
        </section>

        <InvestmentSection />
        <MeetingSection />
        <NewsletterSection />
      </main>
    </Layout>
  );
}
