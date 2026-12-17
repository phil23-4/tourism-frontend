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
  BoltIcon,
  ClockIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
  InformationCircleIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SunIcon,
} from '@heroicons/react/24/outline';

const essentials = [
  {
    title: 'General information',
    icon: GlobeAltIcon,
    copy: 'Zimbabwe is landlocked in southern Africa, bordered by South Africa, Botswana, Zambia and Mozambique. Harare is the capital; traffic drives on the left.',
  },
  {
    title: 'Time zone',
    icon: ClockIcon,
    copy: 'Central Africa Time (CAT), UTC+2 all year. Zimbabwe does not observe daylight saving, so the clocks stay the same.',
  },
  {
    title: 'Currency',
    icon: CurrencyDollarIcon,
    copy: 'The US dollar is widely used alongside the local currency. Cards work in cities and lodges; carry cash for markets and remote areas.',
  },
  {
    title: 'Climate',
    icon: SunIcon,
    copy: 'The dry season runs from April to October. Rains arrive around November and last to March, turning the bush green.',
  },
  {
    title: 'Emergency contacts',
    icon: PhoneIcon,
    copy: 'Save your embassy, insurer and accommodation details before you travel. Local emergency numbers vary by town, so ask your host.',
  },
  {
    title: 'Electricity',
    icon: BoltIcon,
    copy: '220–240V, 50Hz. Type D and G plugs are common, so bring a universal adapter. Power cuts can occur; a torch is useful.',
  },
  {
    title: 'Health & safety',
    icon: ShieldCheckIcon,
    copy: 'Arrange travel insurance, take malaria precautions in low-lying areas and drink bottled or filtered water. Check current health advice before you go.',
  },
  {
    title: 'Communication',
    icon: InformationCircleIcon,
    copy: 'Mobile coverage reaches most cities and main routes. Local SIM cards are easy to buy; Wi-Fi is common in hotels and lodges.',
  },
];

const goodToKnow = [
  {
    title: 'Best time to visit',
    copy: 'April to October for dry-season wildlife viewing; February to May for the fullest Victoria Falls.',
  },
  {
    title: 'Visas',
    copy: 'Requirements depend on nationality. Check the three visa categories before booking flights.',
    href: '/visa-information',
    linkLabel: 'Visa information',
  },
  {
    title: 'Money',
    copy: 'Budget in US dollars. Small notes are useful for tips, markets and park fees; keep a card as backup.',
  },
  {
    title: 'Language',
    copy: 'English is official and widely spoken. Shona and Ndebele are the most common first languages.',
  },
];

export default function PracticalInformation() {
  return (
    <Layout>
      <Seo
        title="Practical information"
        description="Essential practical information for visiting Zimbabwe: time zone, currency, climate, electricity, health, safety and communication."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Plan your trip"
          title="Practical information."
          description="Currency, climate, connectivity and the small details that make a trip run smoothly. Start with the essentials, then plan the rest."
          image="/images/home/hero.jpg"
          imageAlt="Acacia trees on the Zimbabwean savannah at sunset"
        >
          <Link href="/getting-here" className="btn-dark">
            How to get here
          </Link>
          <Link href="/weather" className="btn-outline">
            Weather guide
          </Link>
        </EditorialHero>

        <SubNav
          label="Plan your trip"
          links={PLAN_LINKS}
          activeHref="/practical-information"
        />

        <section className="bg-white">
          <div className="wrap py-2">
            <FactStrip
              items={[
                { label: 'Time zone', value: 'UTC+2', note: 'No daylight saving' },
                { label: 'Currency', value: 'USD', note: 'Widely accepted' },
                { label: 'Languages', value: '16', note: 'English, Shona, Ndebele' },
                { label: 'Power', value: '220–240V', note: 'Type D and G plugs' },
              ]}
            />
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="Essentials"
              title="The things worth knowing."
              description="A quick reference for the questions that come up before every trip."
            />

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {essentials.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="rounded-2xl border border-[#ebe8e1] bg-white p-5"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f1efe9] text-ink">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-[0.9375rem] font-medium tracking-[-0.01em]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[0.8125rem] leading-6 text-ink-muted">
                      {item.copy}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <SectionHeading
              eyebrow="Good to know"
              title="Before you pack."
              description="A little preparation goes a long way — especially around seasons, money and entry requirements."
            />

            <div className="grid gap-6 sm:grid-cols-2">
              {goodToKnow.map((item) => (
                <div key={item.title} className="border-t border-black/10 pt-5">
                  <h3 className="text-[0.9375rem] font-medium text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">{item.copy}</p>
                  {item.href ? (
                    <Link href={item.href} className="link-arrow mt-3 text-[0.8125rem]">
                      {item.linkLabel}
                      <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="grid gap-8 rounded-[2rem] bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/55">
                  Next step
                </p>
                <h2 className="display-sm mt-4 max-w-xl text-white">
                  Turn the list into a route.
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-6 text-white/65">
                  Check entry requirements, pick your season and start with the
                  places that make the trip worthwhile.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/visa-information" className="btn-white">
                  Visa information
                  <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/attractions"
                  className="btn border border-white/25 text-white hover:bg-white/10"
                >
                  Browse attractions
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
