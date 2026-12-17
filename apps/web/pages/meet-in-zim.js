/* eslint-disable @next/next/no-img-element -- remote event imagery is hosted on Cloudinary */
import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import PlaceCard from '../components/common/PlaceCard';
import {
  ArrowUpRightIcon,
  BuildingOffice2Icon,
  GlobeAltIcon,
  MapPinIcon,
  SparklesIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';

const HERO_IMAGE = '/images/events/event.jpg';

const servicesData = [
  {
    name: 'Bid assistance',
    description:
      'Support for associations bidding to bring international conferences to Zimbabwe.',
  },
  {
    name: 'Destination promotion',
    description:
      'We promote Zimbabwe as a meetings, incentives, conferences and exhibitions destination.',
  },
  {
    name: 'Conference planning',
    description:
      'Lobbying, bid submissions and coordination for conferences where ZTA is an associate member.',
  },
  {
    name: 'Destination expertise',
    description:
      'Planners’ guides, local product knowledge and facilitated site inspections.',
  },
  {
    name: 'Incentive travel',
    description:
      'Ideas and partners for incentive programmes that reward and surprise.',
  },
  {
    name: 'Event servicing',
    description:
      'On-site value-added services that complement your programme and delegates.',
  },
];

const conferenceVenues = [
  {
    id: 1,
    name: 'Victoria Falls Rainbow Hotel',
    description: 'Centrally located in the resort town of Victoria Falls.',
    image: '/images/events/conference.jpg',
  },
  {
    id: 2,
    name: 'Harare International Conference Centre',
    description:
      'An international convention centre with unrivalled conferencing capacity in Zimbabwe.',
    image: '/images/events/event.jpg',
  },
  {
    id: 3,
    name: 'Manna Resorts',
    description:
      'Conference venue with accommodation, team-building, sport and wildlife.',
    image: '/images/events/audience.jpg',
  },
];

const exhibitionVenues = [
  {
    id: 1,
    name: 'Harare Exhibition Park',
    description: 'A central exhibition ground in the capital.',
    image: '/images/events/audience.jpg',
  },
  {
    id: 2,
    name: 'Zimbabwe International Exhibition Centre',
    description:
      'A 17-hectare exhibition site close to Harare’s central business district.',
    image: '/images/events/event.jpg',
  },
  {
    id: 3,
    name: 'Sango Conference Centre',
    description:
      'A turnkey exhibition facility with close to 180 sqm of flexible space.',
    image: '/images/events/conference.jpg',
  },
];

function VenueCard({ venue, tag }) {
  return (
    <PlaceCard
      href="/contact"
      image={venue.image}
      title={venue.name}
      badge={tag}
      summary={venue.description}
      aspect="aspect-[4/3]"
      className="group"
    />
  );
}

export default function MeetInZim() {
  return (
    <Layout>
      <Seo
        title="Meet in Zimbabwe"
        description="Plan business events, conferences and incentive trips in Zimbabwe — venues, access and support for meeting planners."
      />

      <div className="pt-[72px]">
        <section className="relative isolate flex min-h-[72vh] items-end overflow-hidden bg-ink text-white">
          <img
            src={HERO_IMAGE}
            alt="Harare International Conference Centre"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = '/images/home/hero.jpg';
            }}
          />
          <div
            className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/55 to-black/35"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 -z-10 bg-gradient-to-r from-black/70 via-black/20 to-transparent"
            aria-hidden="true"
          />
          <div className="wrap flex w-full flex-col justify-end pb-14 pt-36 sm:pb-20">
            <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] backdrop-blur-md">
              <BuildingOffice2Icon className="h-3.5 w-3.5" aria-hidden="true" />
              Business events
            </p>
            <h1 className="display mt-6 max-w-4xl text-white">Meet in Zimbabwe.</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/75 sm:text-lg sm:leading-8">
              World-class venues, warm hospitality and a destination that gives
              your delegates something to talk about long after the closing
              session.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/contact" className="btn-white">
                Plan your event
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="#venues"
                className="btn border border-white/30 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
              >
                Explore venues
              </Link>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-20">
            <div>
              <p className="eyebrow">What we do</p>
              <h2 className="display-sm mt-4 max-w-lg">
                One team behind your event.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-7 text-ink-soft">
                The Zimbabwe National Convention Bureau promotes the country as a
                business events destination — and works alongside planners to
                make each event run smoothly, in the right environment, with
                people who know the destination.
              </p>

              <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                {[
                  { icon: GlobeAltIcon, label: 'International bids' },
                  { icon: BuildingOffice2Icon, label: 'Venue sourcing' },
                  { icon: MapPinIcon, label: 'Site inspections' },
                  { icon: UserGroupIcon, label: 'Delegate support' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label} className="flex items-center gap-3 text-sm text-ink-soft">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1efe9] text-ink">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      {item.label}
                    </li>
                  );
                })}
              </ul>

              <Link href="/contact" className="btn-dark mt-8">
                Talk to the convention bureau
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <img
                className="aspect-[3/4] w-full rounded-2xl object-cover"
                src="/images/events/conference.jpg"
                alt="Zimbabwe conference setting"
                loading="lazy"
              />
              <div className="grid gap-3 pt-8 sm:gap-4">
                <img
                  className="aspect-square w-full rounded-2xl object-cover"
                  src="/images/events/audience.jpg"
                  alt="Conference centre interior"
                  loading="lazy"
                />
                <img
                  className="aspect-[4/5] w-full rounded-2xl object-cover"
                  src="/images/events/event.jpg"
                  alt="Harare conference venue"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="surface-warm section">
          <div className="wrap">
            <p className="eyebrow">Services</p>
            <h2 className="display-sm mt-4 max-w-2xl">
              Support from first bid to final session.
            </h2>

            <div className="mt-10 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {servicesData.map((service, index) => (
                <div key={service.name} className="border-t border-black/10 pt-5">
                  <p className="text-xs font-medium tabular-nums text-ink-muted">
                    0{index + 1}
                  </p>
                  <h3 className="mt-2 text-lg font-medium tracking-[-0.02em]">
                    {service.name}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    {service.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="venues" className="section scroll-mt-24">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Venues</p>
                <h2 className="display-sm mt-4">Conference venues.</h2>
              </div>
              <Link href="/contact" className="link-arrow">
                Enquire about a venue
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {conferenceVenues.map((venue) => (
                <VenueCard key={venue.id} venue={venue} tag="Conference" />
              ))}
            </div>

            <div className="mt-20 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow">Exhibitions</p>
                <h2 className="display-sm mt-4">Exhibition spaces.</h2>
              </div>
              <Link href="/contact" className="link-arrow">
                Enquire about a space
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {exhibitionVenues.map((venue) => (
                <VenueCard key={venue.id} venue={venue} tag="Exhibition" />
              ))}
            </div>
          </div>
        </section>

        <section className="bg-ink py-16 text-white sm:py-20">
          <div className="wrap flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div>
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/55">
                Start planning
              </p>
              <h2 className="display-sm mt-4 max-w-xl text-white">
                Bring your next event to Zimbabwe.
              </h2>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/contact" className="btn-white">
                Contact the bureau
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/getting-here" className="btn border border-white/25 text-white hover:bg-white/10">
                Getting here
              </Link>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
