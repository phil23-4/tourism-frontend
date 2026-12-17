import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import EditorialHero from '../components/common/EditorialHero';
import SectionHeading from '../components/common/SectionHeading';
import FactStrip from '../components/common/FactStrip';
import SubNav from '../components/common/SubNav';
import { PLAN_LINKS } from '../lib/section-nav';
import {
  ArrowUpRightIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';

const visaCategories = [
  {
    key: 'A',
    title: 'Visa free entry',
    description: 'No visa is required before travel for short visits.',
    countries: [
      'Hong Kong',
      'Jamaica',
      'Malaysia',
      'Singapore',
      'Zambia',
      'Ghana',
      'Uganda',
      'Tanzania',
      'Botswana',
    ],
  },
  {
    key: 'B',
    title: 'Visa on arrival',
    description: 'A visa can be issued when you arrive at a port of entry.',
    countries: [
      'United Kingdom',
      'United States',
      'Canada',
      'Australia',
      'Germany',
      'France',
      'Italy',
      'Spain',
      'Japan',
    ],
  },
  {
    key: 'C',
    title: 'Visa before travel',
    description: 'Apply for a visa before you leave for Zimbabwe.',
    countries: ['Iraq', 'Syria', 'Afghanistan', 'Albania', 'Romania'],
  },
];

const requiredDocuments = [
  'Valid passport with at least 6 months validity',
  'Completed visa application form',
  'Recent passport-sized photographs',
  'Proof of sufficient funds',
  'Return ticket or travel itinerary',
];

const applicationSteps = [
  {
    title: 'Confirm your category',
    description:
      'Check whether your nationality falls under visa-free entry, visa on arrival or pre-approval. Start with the categories above.',
  },
  {
    title: 'Prepare your documents',
    description:
      'Gather your passport, photographs, itinerary and proof of funds. Check that your passport has at least six months validity.',
  },
  {
    title: 'Apply through the right channel',
    description:
      'Use the e-Visa portal for Category C, or apply on arrival if your nationality is eligible for a visa on arrival.',
  },
  {
    title: 'Travel with your approval',
    description:
      'Carry a printed or digital copy of your visa or approval letter, along with your return ticket and accommodation details.',
  },
];

const visaFees = [
  { type: 'Single entry', fee: 'US$ 30' },
  { type: 'Double entry', fee: 'US$ 45' },
  { type: 'Multiple entry', fee: 'US$ 55' },
];

export default function VisaInformation() {
  return (
    <Layout>
      <Seo
        title="Visa information"
        description="Zimbabwe visa categories, required documents, application steps and indicative fees for visitors."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Plan your trip"
          title="Visa information."
          description="Zimbabwe uses a three-tier visa regime. Check your nationality, gather the documents, then apply online or on arrival."
          image="/images/plan/aircraft.jpg"
          imageAlt="Aircraft approaching the runway"
        >
          <Link href="#categories" className="btn-dark">
            Check your category
          </Link>
          <a
            href="https://www.evisa.gov.zw"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
          >
            e-Visa portal
            <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
          </a>
        </EditorialHero>

        <SubNav
          label="Plan your trip"
          links={PLAN_LINKS}
          activeHref="/visa-information"
        />

        <section className="bg-white">
          <div className="wrap py-2">
            <FactStrip
              items={[
                { label: 'Visa categories', value: '3', note: 'Free, arrival, pre-approval' },
                { label: 'Single entry', value: 'US$30', note: 'Indicative fee' },
                { label: 'e-Visa', value: 'Online', note: 'Fastest route for pre-approval' },
                { label: 'Passport validity', value: '6 months', note: 'Beyond your stay' },
              ]}
            />
          </div>
        </section>

        <section id="categories" className="section scroll-mt-24">
          <div className="wrap">
            <SectionHeading
              eyebrow="Entry categories"
              title="Know your category."
              description="Most visitors fall into one of three groups. Find your nationality, then follow the route that applies to you."
            />

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {visaCategories.map((category) => (
                <article
                  key={category.key}
                  className="flex flex-col rounded-2xl border border-[#ebe8e1] bg-white p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.13em] text-ink-muted">
                      Category {category.key}
                    </span>
                    <span className="rounded-full bg-[#f1efe9] px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft">
                      {category.countries.length}+ nationalities
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold tracking-[-0.03em]">
                    {category.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    {category.description}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[#f0ede7] pt-4">
                    {category.countries.map((country) => (
                      <span
                        key={country}
                        className="rounded-full bg-[#f7f6f2] px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft"
                      >
                        {country}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-6 max-w-2xl text-xs leading-5 text-ink-muted">
              These lists are a guide, not a legal determination. Confirm your
              status with the Department of Immigration Control or the e-Visa
              portal before booking travel.
            </p>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <SectionHeading
                eyebrow="How to apply"
                title="Four steps to arrival."
                description="Apply early enough to allow for processing, especially if you need a visa before travel."
              />

              <ol className="mt-8 space-y-6">
                {applicationSteps.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-[0.9375rem] font-medium text-ink">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-ink-soft">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-[#e3dfd7] bg-white p-6 sm:p-8">
              <h3 className="text-xl font-semibold tracking-[-0.02em]">
                Required documents
              </h3>
              <ul className="mt-5 space-y-3">
                {requiredDocuments.map((document) => (
                  <li key={document} className="flex gap-3 text-sm leading-6 text-ink-soft">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    {document}
                  </li>
                ))}
              </ul>

              <div className="mt-7 border-t border-[#ebe8e1] pt-6">
                <h3 className="text-xl font-semibold tracking-[-0.02em]">
                  Visa fees
                </h3>
                <dl className="mt-4 space-y-3">
                  {visaFees.map((item) => (
                    <div
                      key={item.type}
                      className="flex items-center justify-between gap-4 border-b border-[#f3f0ea] pb-3 text-sm last:border-0 last:pb-0"
                    >
                      <dt className="text-ink-soft">{item.type}</dt>
                      <dd className="font-medium text-ink">{item.fee}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-xs leading-5 text-ink-muted">
                  Fees are indicative and set by the Department of Immigration.
                  Confirm the current fee when you apply.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-[2rem] bg-ink p-8 text-white sm:p-10">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/55">
                Apply online
              </p>
              <h2 className="mt-4 max-w-lg text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
                The e-Visa portal is the fastest route.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-white/65">
                Create an application, upload your documents and track the
                decision before you travel. Use the official Government of
                Zimbabwe portal.
              </p>
              <a
                href="https://www.evisa.gov.zw"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-white mt-8"
              >
                Open the e-Visa portal
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="rounded-2xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
              <p className="eyebrow">Need help?</p>
              <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em]">
                Department of Immigration Control
              </h3>
              <address className="mt-4 space-y-1 not-italic text-sm leading-6 text-ink-soft">
                <p>Linquenda House</p>
                <p>Corner Seventh Street / Central Avenue</p>
                <p>P.O. Box CY 342, Causeway</p>
                <p>Harare, Zimbabwe</p>
              </address>
              <Link href="/contact" className="link-arrow mt-6">
                Contact Visit Zimbabwe
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
