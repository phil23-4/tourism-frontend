import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import EditorialHero from '../components/common/EditorialHero';
import SectionHeading from '../components/common/SectionHeading';
import FactStrip from '../components/common/FactStrip';
import {
  ArrowUpRightIcon,
  BuildingOffice2Icon,
  CircleStackIcon,
  Cog6ToothIcon,
  CpuChipIcon,
  GlobeAltIcon,
  SunIcon,
} from '@heroicons/react/24/outline';

const investmentContent = [
  {
    title: 'Strategic Location',
    subtitle: 'Gateway to Southern Africa',
    content: `Zimbabwe occupies a central position in Southern Africa, providing strategic access to regional markets through well-developed road networks. The country connects South Africa, Zambia, Mozambique, and Botswana.

The country's position offers excellent connectivity to major ports in Mozambique and South Africa, facilitating international trade. Zimbabwe's central location provides access to a market of over 300 million people in the SADC region.

Zimbabwe's strategic position is enhanced by:
• Modern road networks connecting to regional markets
• Railway systems linking major cities
• Three international airports
• Access to Indian Ocean ports through Mozambique`,
    image: '/images/plan/terminal.jpg',
  },
  {
    title: 'Natural Resources',
    subtitle: 'Abundant mineral and agricultural wealth',
    content: `Zimbabwe is endowed with vast natural resources, making it one of Africa's richest countries in terms of natural wealth. The country possesses over 40 different types of minerals in its geological formations.

Key mineral resources include:
• Gold - One of Africa's largest reserves
• Platinum - World's second-largest platinum reserves
• Diamonds - Significant diamond deposits
• Lithium - Among the world's largest lithium deposits
• Chrome - Substantial chromium ore reserves

Beyond minerals, Zimbabwe features:
• Rich agricultural land with diverse farming conditions
• Abundant wildlife and tourist attractions
• Significant water resources and favorable climate
• Vast forestry resources`,
    image: '/images/home/savannah.jpg',
  },
  {
    title: 'Investment Benefits',
    subtitle: 'Attractive investment framework',
    content: `Zimbabwe offers numerous advantages and incentives for investors looking to establish or expand their business operations in the country.

Key investment benefits:
• 100% ownership of investments permitted in most sectors
• Free repatriation of capital and dividends
• Double Taxation Agreements with several countries
• Export Processing Zone incentives
• Duty-free import of capital equipment

Additional advantages:
• Investment protection guarantees
• Access to regional and international markets
• Special Economic Zones with tax incentives
• One-stop investment facilitation center`,
    image: '/images/events/event.jpg',
  },
];

const quickFacts = [
  { label: 'Market access', value: '300M+', note: 'Regional consumer base' },
  { label: 'Natural resources', value: '40+', note: 'Types of minerals' },
  { label: 'Literacy rate', value: '94%', note: 'Skilled workforce' },
  { label: 'Profit repatriation', value: '100%', note: 'Capital and dividends' },
];

const investmentSectors = [
  {
    title: 'Mining & Minerals',
    content:
      'One of the largest deposits of platinum and chromium resources in the world, alongside gold, diamonds and lithium.',
    icon: CircleStackIcon,
  },
  {
    title: 'Agriculture',
    content:
      'Rich soils, a favourable climate and sophisticated farming systems, from tobacco and horticulture to livestock.',
    icon: SunIcon,
  },
  {
    title: 'Manufacturing',
    content:
      'A well-developed base with opportunities in food processing, textiles, chemicals and metal products.',
    icon: Cog6ToothIcon,
  },
  {
    title: 'Tourism',
    content:
      'Home to Victoria Falls and diverse wildlife, with opportunities across hospitality and tourism infrastructure.',
    icon: GlobeAltIcon,
  },
  {
    title: 'Infrastructure',
    content:
      'Major development opportunities in energy, transportation, telecommunications and urban development.',
    icon: BuildingOffice2Icon,
  },
  {
    title: 'Technology',
    content:
      'A growing ICT sector with opportunities in digital infrastructure, software development and tech services.',
    icon: CpuChipIcon,
  },
];

function InvestmentBody({ text }) {
  const blocks = text.split('\n\n');

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const lines = block.split('\n').filter(Boolean);
        const bullets = lines.filter((line) => line.startsWith('•'));
        const intro = lines.filter((line) => !line.startsWith('•'));

        if (bullets.length > 0) {
          return (
            <div key={index}>
              {intro.length > 0 && (
                <p className="text-[0.9375rem] leading-7 text-ink-soft">
                  {intro.join(' ')}
                </p>
              )}
              <ul className="mt-3 space-y-2">
                {bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="flex gap-2.5 text-[0.9375rem] leading-6 text-ink-soft"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {bullet.replace('• ', '')}
                  </li>
                ))}
              </ul>
            </div>
          );
        }

        return (
          <p key={index} className="text-[0.9375rem] leading-7 text-ink-soft">
            {block}
          </p>
        );
      })}
    </div>
  );
}

function PlanNav() {
  return (
    <nav aria-label="Investment" className="border-b border-[#ebe8e1] bg-white">
      <div className="wrap flex flex-wrap gap-2 py-3">
        <span className="shrink-0 rounded-full bg-ink px-4 py-2 text-[0.8125rem] font-medium text-white">
          Why invest
        </span>
        <Link
          href="/special-economic-zones"
          className="shrink-0 rounded-full px-4 py-2 text-[0.8125rem] font-medium text-ink-soft transition hover:bg-[#f3f1eb] hover:text-ink"
        >
          Special economic zones
        </Link>
        <Link
          href="/meet-in-zim"
          className="shrink-0 rounded-full px-4 py-2 text-[0.8125rem] font-medium text-ink-soft transition hover:bg-[#f3f1eb] hover:text-ink"
        >
          Meet in Zimbabwe
        </Link>
        <Link
          href="/contact"
          className="shrink-0 rounded-full px-4 py-2 text-[0.8125rem] font-medium text-ink-soft transition hover:bg-[#f3f1eb] hover:text-ink"
        >
          Talk to the team
        </Link>
      </div>
    </nav>
  );
}

export default function WhyInvest() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <Layout>
      <Seo
        title="Why Invest in Zimbabwe"
        description="Discover the investment opportunities and advantages of doing business in Zimbabwe."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="Investment"
          title="Why invest in Zimbabwe."
          description="A young, connected economy with abundant resources, a skilled workforce and open doors for private partners."
          image="/images/events/event.jpg"
          imageAlt="A modern conference hall set for a business event"
        >
          <Link href="/contact" className="btn-dark">
            Talk to our team
          </Link>
          <Link href="/special-economic-zones" className="btn-outline">
            Explore incentives
          </Link>
        </EditorialHero>

        <PlanNav />

        <section className="bg-white">
          <div className="wrap py-2">
            <FactStrip items={quickFacts} />
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="The case"
              title="Reasons to invest."
              description="Zimbabwe combines location, resources and a reform agenda. These are the fundamentals that make it worth a closer look."
            />

            <div className="mt-10 grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
              <div role="tablist" aria-label="Reasons to invest" className="flex flex-col gap-2">
                {investmentContent.map((content, index) => (
                  <button
                    key={content.title}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === index}
                    aria-controls={`invest-panel-${index + 1}`}
                    onClick={() => setActiveTab(index)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      activeTab === index
                        ? 'border-ink bg-ink text-white'
                        : 'border-[#ebe8e1] bg-white text-ink hover:border-[#d8d3c9]'
                    }`}
                  >
                    <span
                      className={`text-[0.6875rem] font-medium tabular-nums ${
                        activeTab === index ? 'text-white/55' : 'text-ink-muted'
                      }`}
                    >
                      0{index + 1}
                    </span>
                    <span className="mt-2 block text-[0.9375rem] font-medium">
                      {content.title}
                    </span>
                    <span
                      className={`mt-1 block text-xs ${
                        activeTab === index ? 'text-white/60' : 'text-ink-muted'
                      }`}
                    >
                      {content.subtitle}
                    </span>
                  </button>
                ))}
              </div>

              <div>
                {investmentContent.map((content, index) => (
                  <div
                    key={content.title}
                    id={`invest-panel-${index + 1}`}
                    role="tabpanel"
                    aria-label={content.title}
                    className={activeTab === index ? 'grid gap-8 md:grid-cols-[1.05fr_1fr] md:items-start' : 'hidden'}
                  >
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#efede6]">
                      <Image
                        src={content.image}
                        alt={content.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 45vw"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <p className="eyebrow">{content.subtitle}</p>
                      <h3 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-[2rem]">
                        {content.title}
                      </h3>
                      <div className="mt-5">
                        <InvestmentBody text={content.content} />
                      </div>
                      <div className="mt-6 flex flex-wrap gap-3">
                        <Link href="/contact" className="btn-dark btn-sm">
                          Discuss this opportunity
                        </Link>
                        <Link href="/special-economic-zones" className="btn-outline btn-sm">
                          See incentives
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap">
            <SectionHeading
              eyebrow="Sectors"
              title="Where the opportunity is."
              description="Six sectors where Zimbabwe already has depth — and room for new partners."
            />

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {investmentSectors.map((sector) => {
                const Icon = sector.icon;
                return (
                  <article
                    key={sector.title}
                    className="group rounded-2xl border border-[#e3dfd7] bg-white p-6 transition hover:border-[#d0cbc1]"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f1efe9] text-ink transition group-hover:bg-ink group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-medium tracking-[-0.02em]">
                      {sector.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-ink-soft">{sector.content}</p>
                    <Link href="/contact" className="link-arrow mt-5 text-[0.8125rem]">
                      Explore this sector
                      <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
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
                  Bring the idea. We will help with the ground game.
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-6 text-white/65">
                  Ask about licensing, incentives or a site visit. The investment
                  team will point you to the right people.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/contact" className="btn-white">
                  Contact the investment team
                  <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/special-economic-zones"
                  className="btn border border-white/25 text-white hover:bg-white/10"
                >
                  Special economic zones
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
