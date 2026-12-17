import Link from 'next/link';
import Image from 'next/image';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import EditorialHero from '../components/common/EditorialHero';
import SectionHeading from '../components/common/SectionHeading';
import FactStrip from '../components/common/FactStrip';
import SubNav from '../components/common/SubNav';
import { INVEST_LINKS } from '../lib/section-nav';
import {
  ArrowUpRightIcon,
  BoltIcon,
  CheckIcon,
  CurrencyDollarIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';

const sezBenefits = [
  {
    title: 'Tax incentives',
    description:
      'Corporate tax exemption for the first five years of operation, followed by 15% thereafter.',
    icon: CurrencyDollarIcon,
  },
  {
    title: 'Duty-free imports',
    description:
      'Duty-free importation of capital equipment and raw materials for approved projects.',
    icon: ShieldCheckIcon,
  },
  {
    title: 'Strategic location',
    description:
      'Access to major transport corridors and regional markets across southern Africa.',
    icon: MapPinIcon,
  },
  {
    title: 'Fast-track processing',
    description:
      'Expedited licensing and permit approvals through a one-stop investment facility.',
    icon: BoltIcon,
  },
];

const sezLocations = [
  {
    name: 'Victoria Falls',
    description: 'Tourism and financial services hub',
    focus: ['Tourism', 'Financial services', 'Healthcare'],
    image: '/images/home/savannah.jpg',
  },
  {
    name: 'Bulawayo',
    description: 'Industrial and manufacturing hub',
    focus: ['Manufacturing', 'Leather processing', 'Textile production'],
    image: '/images/events/event.jpg',
  },
  {
    name: 'Beitbridge',
    description: 'Logistics and trade hub',
    focus: ['Logistics', 'Trade', 'Transportation'],
    image: '/images/plan/terminal.jpg',
  },
];

const sezPermits = [
  {
    title: "Developer's permit",
    description: 'For developing and operating an SEZ.',
    requirements: [
      'Business proposal and development plan',
      'Proof of financial capacity',
      'Environmental impact assessment',
      'Land ownership or lease documentation',
    ],
  },
  {
    title: "Investor's licence",
    description: 'For conducting business within an SEZ.',
    requirements: [
      'Business plan and investment details',
      'Company registration documents',
      'Financial statements or projections',
      'Environmental compliance plan',
    ],
  },
];

const sezRequirements = [
  'Detailed business proposal and investment plan',
  'Company registration documents',
  'Tax clearance certificate',
  'Environmental Impact Assessment (where applicable)',
  'Proof of funding or financial capacity',
  'Land ownership or lease documentation',
  'Development and construction plans',
  'Local authority approval',
];

const sezIncentives = {
  fiscal: [
    '0% corporate income tax for the first 5 years',
    '15% corporate income tax thereafter',
    'Duty-free importation of capital equipment',
    'Special Initial Allowance — 50% of cost from year one',
    'Zero VAT on raw materials and equipment',
  ],
  nonFiscal: [
    'One-stop-shop administrative facility',
    'Automatic investment licence after 30 days',
    'Residence permits for foreign staff',
    'Permission to maintain foreign currency accounts',
    'Exemption from the Indigenisation Act',
  ],
};

const publicSezs = [
  {
    name: 'Sunway City Harare',
    location: 'Harare',
    focus: 'Hi-tech, light industry, pharmaceuticals',
    status: 'Operational',
  },
  {
    name: 'Victoria Falls',
    location: 'Matabeleland North',
    focus: 'Tourism, financial services',
    status: 'Under development',
  },
  {
    name: 'Belmont-Kelvin-Thorngrove',
    location: 'Bulawayo',
    focus: 'Industrial and manufacturing',
    status: 'Operational',
  },
  {
    name: 'Imvumila',
    location: 'Bulawayo',
    focus: 'Industrial development',
    status: 'Under development',
  },
];

function CheckList({ items }) {
  return (
    <ul className="mt-5 space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-sm leading-6 text-ink-soft">
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

export default function SpecialEconomicZones() {
  return (
    <Layout>
      <Seo
        title="Special Economic Zones"
        description="Explore Zimbabwe's Special Economic Zones: incentives, locations, permits and application requirements for investors."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Investment"
          title="Special economic zones."
          description="Designated hubs with tax incentives, streamlined approvals and infrastructure built for export-facing businesses."
          image="/images/plan/terminal.jpg"
          imageAlt="Aircraft at an international terminal"
        >
          <Link href="/contact" className="btn-dark">
            Talk to the team
          </Link>
          <Link href="/why-invest" className="btn-outline">
            Why invest
          </Link>
        </EditorialHero>

        <SubNav
          label="Investment"
          links={INVEST_LINKS}
          activeHref="/special-economic-zones"
        />

        <section className="bg-white">
          <div className="wrap py-2">
            <FactStrip
              items={[
                { label: 'Corporate tax', value: '0%', note: 'First 5 years' },
                { label: 'Thereafter', value: '15%', note: 'Corporate income tax' },
                { label: 'Public SEZs', value: '4', note: 'Operational and in development' },
                { label: 'Licence decision', value: '30 days', note: 'Automatic after approval' },
              ]}
            />
          </div>
        </section>

        <section className="section">
          <div className="wrap grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <SectionHeading
              eyebrow="Overview"
              title="Built for investors."
              description="Zimbabwe's Special Economic Zones are designated areas with premium incentives, world-class infrastructure and streamlined administration. They are placed to take advantage of regional corridors and sector strengths."
            />

            <div className="grid gap-5 sm:grid-cols-2">
              {sezBenefits.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <article
                    key={benefit.title}
                    className="rounded-2xl border border-[#ebe8e1] bg-white p-6"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1efe9] text-ink">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-[0.9375rem] font-medium">
                      {benefit.title}
                    </h3>
                    <p className="mt-1.5 text-[0.8125rem] leading-6 text-ink-muted">
                      {benefit.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap">
            <SectionHeading
              eyebrow="Locations"
              title="Where the zones are."
              description="Each zone is built around a sector advantage, from tourism in Victoria Falls to manufacturing in Bulawayo."
            />

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {sezLocations.map((location) => (
                <article
                  key={location.name}
                  className="overflow-hidden rounded-2xl border border-[#e3dfd7] bg-white"
                >
                  <div className="relative aspect-[4/3] bg-[#efede6]">
                    <Image
                      src={location.image}
                      alt={location.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-medium tracking-[-0.02em]">
                      {location.name}
                    </h3>
                    <p className="mt-1 text-[0.8125rem] text-ink-muted">
                      {location.description}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {location.focus.map((item) => (
                        <span
                          key={item}
                          className="rounded-full bg-[#f4f2ec] px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="Incentives"
              title="What you get."
              description="A package designed to lower the cost of starting and scaling an export-facing operation."
            />

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
                <h3 className="text-xl font-semibold tracking-[-0.02em]">
                  Fiscal incentives
                </h3>
                <CheckList items={sezIncentives.fiscal} />
              </div>
              <div className="rounded-2xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
                <h3 className="text-xl font-semibold tracking-[-0.02em]">
                  Non-fiscal incentives
                </h3>
                <CheckList items={sezIncentives.nonFiscal} />
              </div>
            </div>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap">
            <SectionHeading
              eyebrow="Permits"
              title="Two routes in."
              description="Developers and operating businesses apply under different permits. Both use the same one-stop process."
            />

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {sezPermits.map((permit) => (
                <article
                  key={permit.title}
                  className="rounded-2xl border border-[#e3dfd7] bg-white p-6 sm:p-8"
                >
                  <h3 className="text-xl font-semibold tracking-[-0.02em]">
                    {permit.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    {permit.description}
                  </p>
                  <CheckList items={permit.requirements} />
                </article>
              ))}
            </div>

            <div className="mt-12 rounded-2xl border border-[#e3dfd7] bg-white p-6 sm:p-8">
              <p className="eyebrow">Application requirements</p>
              <h3 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
                What to prepare.
              </h3>
              <div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                {sezRequirements.map((requirement, index) => (
                  <div key={requirement} className="border-t border-[#ebe8e1] pt-4">
                    <span className="text-[0.6875rem] font-medium tabular-nums text-ink-muted">
                      0{index + 1}
                    </span>
                    <p className="mt-2 text-sm leading-6 text-ink-soft">{requirement}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="Public zones"
              title="Zones already open."
              description="Government-owned zones at different stages of development."
            />

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {publicSezs.map((sez) => (
                <div
                  key={sez.name}
                  className="flex flex-col rounded-2xl border border-[#ebe8e1] bg-white p-5"
                >
                  <span
                    className={`w-fit rounded-full px-2.5 py-1 text-[0.6875rem] font-medium ${
                      sez.status === 'Operational'
                        ? 'bg-[#e9f3ec] text-accent-dark'
                        : 'bg-[#f1efe9] text-ink-soft'
                    }`}
                  >
                    {sez.status}
                  </span>
                  <h3 className="mt-4 text-base font-medium tracking-[-0.02em]">
                    {sez.name}
                  </h3>
                  <p className="mt-1 text-[0.8125rem] text-ink-muted">{sez.location}</p>
                  <p className="mt-3 text-[0.8125rem] leading-6 text-ink-soft">
                    {sez.focus}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="pb-20 sm:pb-24">
          <div className="wrap">
            <div className="grid gap-8 rounded-[2rem] bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/55">
                  Next step
                </p>
                <h2 className="display-sm mt-4 max-w-xl text-white">
                  Find the right zone for your project.
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-6 text-white/65">
                  Tell us what you are building and where you want to be. The
                  investment team will help with the licence and incentives.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/contact" className="btn-white">
                  Contact the investment team
                  <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/why-invest"
                  className="btn border border-white/25 text-white hover:bg-white/10"
                >
                  Why invest in Zimbabwe
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
