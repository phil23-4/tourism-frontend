import Image from 'next/image';
import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import EditorialHero from '../components/common/EditorialHero';
import SectionHeading from '../components/common/SectionHeading';
import FactStrip from '../components/common/FactStrip';
import {
  ArrowUpRightIcon,
  ArrowsRightLeftIcon,
  KeyIcon,
  MapIcon,
  MapPinIcon,
} from '@heroicons/react/24/outline';

const planLinks = [
  { name: 'Getting here', href: '/getting-here' },
  { name: 'Visa information', href: '/visa-information' },
  { name: 'Practical information', href: '/practical-information' },
  { name: 'Weather guide', href: '/weather' },
];

const airports = [
  {
    name: 'Robert Gabriel Mugabe International Airport',
    code: 'HRE',
    location: 'Harare',
    description: 'The main international gateway, with connections across Africa, the Middle East and Europe.',
    airlines: ['Emirates', 'Ethiopian Airlines', 'Kenya Airways', 'South African Airways'],
    image: '/images/plan/terminal.jpg',
  },
  {
    name: 'Victoria Falls International Airport',
    code: 'VFA',
    location: 'Victoria Falls',
    description: 'The closest arrival point for the falls, Zambezi cruises and the safari circuits of the north-west.',
    airlines: ['British Airways', 'Fastjet', 'Kenya Airways'],
    image: '/images/plan/aircraft.jpg',
  },
  {
    name: 'Joshua Mqabuko Nkomo International Airport',
    code: 'BUQ',
    location: 'Bulawayo',
    description: 'The gateway to Matobo Hills, the Matopos and Zimbabwe’s second-largest city.',
    airlines: ['Air Zimbabwe', 'Fastjet'],
    image: '/images/plan/airport-wing.jpg',
  },
];

const borderPosts = [
  {
    name: 'Beitbridge',
    country: 'South Africa',
    hours: '24 hours',
    description: 'The busiest road crossing between Zimbabwe and South Africa, connecting with Limpopo province.',
  },
  {
    name: 'Chirundu',
    country: 'Zambia',
    hours: '24 hours',
    description: 'The main crossing over the Zambezi on the north–south corridor, linking Harare and Lusaka.',
  },
];

const transportOptions = [
  {
    title: 'Car rental',
    description: 'International and local rental desks operate at Harare, Victoria Falls and Bulawayo. Book ahead in peak season.',
    icon: KeyIcon,
  },
  {
    title: 'Shuttle services',
    description: 'Private transfers and lodge shuttles connect the airports with Victoria Falls town, Harare and the main lodges.',
    icon: ArrowsRightLeftIcon,
  },
  {
    title: 'Local transport',
    description: 'Intercity coaches link the major centres; taxis and ride-hailing are available in Harare and Bulawayo.',
    icon: MapIcon,
  },
];

function PlanNav() {
  return (
    <nav aria-label="Plan your trip" className="border-b border-[#ebe8e1] bg-white">
      <div className="wrap flex flex-wrap gap-2 py-3">
        {planLinks.map((link) => {
          const active = link.href === '/getting-here';
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`shrink-0 rounded-full px-4 py-2 text-[0.8125rem] font-medium transition ${
                active
                  ? 'bg-ink text-white'
                  : 'text-ink-soft hover:bg-[#f3f1eb] hover:text-ink'
              }`}
            >
              {link.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function GettingHere() {
  return (
    <Layout>
      <Seo
        title="Plan your trip: getting to Zimbabwe"
        description="How to get to Zimbabwe by air and road, plus practical advice for getting around — airports, border posts and local transport."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Plan your trip"
          title="Getting to Zimbabwe."
          description="Three international airports, two major land borders and a growing network of transfers — here is how to arrive, and how to move once you are here."
          image="/images/plan/airport-wing.jpg"
          imageAlt="An aircraft wing above clouds at sunrise"
        >
          <Link href="#airports" className="btn-dark">
            Explore arrival options
          </Link>
          <Link href="/visa-information" className="btn-outline">
            Check visa requirements
          </Link>
        </EditorialHero>

        <PlanNav />

        <section className="bg-white">
          <div className="wrap py-2">
            <FactStrip
              items={[
                { label: 'International airports', value: '3', note: 'Harare, Victoria Falls, Bulawayo' },
                { label: 'Major land borders', value: '2', note: 'South Africa and Zambia' },
                { label: 'Time zone', value: 'UTC+2', note: 'Central Africa Time' },
                { label: 'Currency', value: 'USD', note: 'Widely accepted' },
              ]}
            />
          </div>
        </section>

        <section id="airports" className="section scroll-mt-24">
          <div className="wrap">
            <SectionHeading
              eyebrow="By air"
              title="International airports."
              description="All three gateways are modern and manageable. Pick the one closest to the part of Zimbabwe you are visiting."
            />

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {airports.map((airport) => (
                <article
                  key={airport.code}
                  className="group overflow-hidden rounded-2xl border border-[#ebe8e1] bg-white"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#efede6]">
                    <Image
                      src={airport.image}
                      alt={airport.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <span className="badge-solid absolute left-4 top-4">{airport.code}</span>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-medium leading-6 tracking-[-0.02em] text-ink">
                      {airport.name}
                    </h3>
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-muted">
                      <MapPinIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {airport.location}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-ink-soft">{airport.description}</p>

                    <div className="mt-5 border-t border-[#f0ede7] pt-4">
                      <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                        Airlines
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {airport.airlines.map((airline) => (
                          <span
                            key={airline}
                            className="rounded-full bg-[#f4f2ec] px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft"
                          >
                            {airline}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <SectionHeading
                eyebrow="By road"
                title="Border posts."
                description="Self-driving is a rewarding way to see the region. The two main crossings are open around the clock."
              />
              <p className="mt-6 max-w-md text-sm leading-6 text-ink-muted">
                Carry your vehicle registration, insurance and a yellow-fever
                certificate if you are arriving from a risk country. Allow extra
                time at Beitbridge during holidays.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {borderPosts.map((post) => (
                <div
                  key={post.name}
                  className="rounded-2xl border border-[#e3dfd7] bg-white p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.13em] text-ink-muted">
                      Road border
                    </span>
                    <span className="rounded-full bg-[#f4f2ec] px-2.5 py-1 text-[0.6875rem] text-ink-soft">
                      {post.hours}
                    </span>
                  </div>
                  <h3 className="mt-5 text-2xl font-semibold tracking-[-0.03em] text-ink">
                    {post.name}
                  </h3>
                  <p className="mt-1 text-sm text-ink-muted">From {post.country}</p>
                  <p className="mt-4 text-sm leading-6 text-ink-soft">{post.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="On the ground"
              title="Getting around."
              description="Distances are long but the roads between the main centres are good. Choose the pace that suits your trip."
            />

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {transportOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <div
                    key={option.title}
                    className="rounded-2xl border border-[#ebe8e1] bg-white p-6"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f1efe9] text-ink">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-medium tracking-[-0.02em]">
                      {option.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-ink-soft">{option.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="pb-20 sm:pb-24">
          <div className="wrap">
            <div className="grid gap-8 rounded-[2rem] bg-[#f7f6f2] p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="eyebrow">Next steps</p>
                <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                  Plan the rest of the trip.
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-6 text-ink-soft">
                  Check entry requirements, pack for the season and leave room
                  for the places you have not heard of yet.
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:w-[390px]">
                {[
                  { name: 'Visa information', href: '/visa-information' },
                  { name: 'Practical information', href: '/practical-information' },
                  { name: 'Weather guide', href: '/weather' },
                  { name: 'Browse attractions', href: '/attractions' },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group flex items-center justify-between gap-3 rounded-full border border-[#e3dfd7] bg-white px-4 py-3 text-sm font-medium text-ink transition hover:border-ink"
                  >
                    {link.name}
                    <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-ink-muted transition group-hover:text-ink" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
