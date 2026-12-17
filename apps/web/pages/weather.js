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

const seasons = [
  {
    name: 'Cool dry season',
    months: 'May – August',
    weather: 'Mild days (20–25°C), cold nights, almost no rain.',
    bestFor: 'Game viewing, Victoria Falls, hiking, city breaks.',
  },
  {
    name: 'Hot dry season',
    months: 'September – October',
    weather: 'Hot and dry (25–35°C), dusty bush, low water levels.',
    bestFor: 'Wildlife at waterholes, birding, budget travel.',
  },
  {
    name: 'Rainy season',
    months: 'November – March',
    weather: 'Warm with afternoon thunderstorms; green landscapes.',
    bestFor: 'Victoria Falls at peak flow (Feb–May), photography, fewer crowds.',
  },
  {
    name: 'Shoulder season',
    months: 'April',
    weather: 'Warm days, cooling nights, rain tapering off.',
    bestFor: 'Waterfalls, walking safaris, comfortable temperatures.',
  },
];

const packing = [
  'Layers: warm days and cold nights are common, particularly from May to August.',
  'Sun protection: a hat, sunscreen and sunglasses — the high-altitude sun is strong year-round.',
  'A light rain jacket and insect repellent if you travel between November and March.',
  'Neutral-coloured clothing for walking safaris, plus binoculars for wildlife.',
];

export default function Weather() {
  return (
    <Layout>
      <Seo
        title="Weather guide"
        description="Zimbabwe's seasons, typical temperatures and the best time to visit Victoria Falls, Hwange and the Eastern Highlands."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Plan your trip"
          title="When to visit Zimbabwe."
          description="Zimbabwe sits on a high plateau, so days are usually warm and nights can be cold. Plan around the seasons rather than a single forecast."
          image="/images/home/victoria-falls.jpg"
          imageAlt="Acacia trees on the savannah at sunset"
        >
          <Link href="#seasons" className="btn-dark">
            See the seasons
          </Link>
          <Link href="/practical-information" className="btn-outline">
            Practical information
          </Link>
        </EditorialHero>

        <SubNav label="Plan your trip" links={PLAN_LINKS} activeHref="/weather" />

        <section className="bg-white">
          <div className="wrap py-2">
            <FactStrip
              items={[
                { label: 'Dry season', value: 'Apr–Oct', note: 'Wildlife and walking' },
                { label: 'Rains', value: 'Nov–Mar', note: 'Green landscapes' },
                { label: 'Coolest months', value: 'May–Aug', note: 'Cold nights' },
                { label: 'Falls peak flow', value: 'Feb–May', note: 'Victoria Falls' },
              ]}
            />
          </div>
        </section>

        <section id="seasons" className="section scroll-mt-24">
          <div className="wrap">
            <SectionHeading
              eyebrow="The year"
              title="Four seasons, four moods."
              description="There is no bad time to visit, but the season changes what you see and how you travel."
            />

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {seasons.map((season, index) => (
                <article
                  key={season.name}
                  className="flex flex-col rounded-2xl border border-[#ebe8e1] bg-white p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[0.6875rem] font-medium tabular-nums text-ink-muted">
                      0{index + 1}
                    </span>
                    <span className="rounded-full bg-[#f1efe9] px-2.5 py-1 text-[0.6875rem] font-medium text-ink-soft">
                      {season.months}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-medium tracking-[-0.02em]">
                    {season.name}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-ink-soft">
                    {season.weather}
                  </p>
                  <div className="mt-5 border-t border-[#f0ede7] pt-4">
                    <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      Good for
                    </p>
                    <p className="mt-1 text-sm leading-6 text-ink-soft">
                      {season.bestFor}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
            <div>
              <SectionHeading
                eyebrow="Pack for both"
                title="Warm days, cold nights."
                description="The altitude makes the difference. A morning game drive can start near freezing in July and end in a T-shirt."
              />

              <div className="mt-7 rounded-2xl border border-[#e3dfd7] bg-white p-6">
                <ul className="space-y-3">
                  {packing.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-6 text-ink-soft">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <SectionHeading
                eyebrow="Victoria Falls"
                title="Time the water."
                description="The falls change character with the season. Neither high water nor low water is the wrong choice — they are different experiences."
              />

              <div className="mt-7 rounded-2xl bg-ink p-7 text-white sm:p-8">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/55">
                  Peak flow
                </p>
                <p className="display-sm mt-3 text-white">Feb — May</p>
                <p className="mt-4 max-w-md text-sm leading-6 text-white/70">
                  After the summer rains the falls are at their most dramatic.
                  Expect spray, rainbows and a very wet viewpoint.
                </p>
                <div className="mt-7 grid grid-cols-2 gap-4 border-t border-white/15 pt-5">
                  <div>
                    <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-white/50">
                      High water
                    </p>
                    <p className="mt-1 text-sm text-white">Feb – May</p>
                  </div>
                  <div>
                    <p className="text-[0.6875rem] uppercase tracking-[0.12em] text-white/50">
                      Low water
                    </p>
                    <p className="mt-1 text-sm text-white">Sep – Dec</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="flex flex-col gap-6 rounded-[2rem] bg-[#f7f6f2] p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="eyebrow">Next step</p>
                <h2 className="display-sm mt-3 max-w-xl">
                  Pick a season, then plan the route.
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-6 text-ink-soft">
                  Check entry requirements and practical details before you book.
                  This guide is general information, not a forecast.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
                <Link href="/getting-here" className="btn-dark">
                  Getting here
                  <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/visa-information" className="btn-outline">
                  Visa information
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
