import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import EditorialHero from '../components/common/EditorialHero';
import SectionHeading from '../components/common/SectionHeading';
import FactStrip from '../components/common/FactStrip';
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';

const aboutContent = [
  {
    title: 'Ancient Zimbabwe',
    subtitle: 'Early civilizations and kingdoms',
    content: `The area now known as Zimbabwe was once the site of many sophisticated African states. The most impressive was the Kingdom of Great Zimbabwe, which flourished from the 11th to the 15th century and left behind the remarkable stone structures of Great Zimbabwe.

Great Zimbabwe was the capital of the Kingdom of Zimbabwe during the country's Late Iron Age. The monument was constructed between the 11th and 15th centuries and at its peak, could have housed up to 18,000 people.

The Rozvi Empire, which succeeded Great Zimbabwe, was defeated in the early 19th century by invading Nguni peoples from present-day South Africa. By the 1880s, European colonizers arrived in the region.`,
  },
  {
    title: 'Colonial Period',
    subtitle: 'British colonization and Rhodesia',
    content: `In the late 19th century, the British South Africa Company, led by Cecil Rhodes, colonized the region. The territory was named "Rhodesia" after Rhodes and was administered by his company. In 1923, the company's administration ended, and the territory became a self-governing British colony.

In 1965, the white minority government, led by Ian Smith, unilaterally declared independence from Britain, creating Rhodesia as an unrecognized state. This led to international sanctions and a prolonged guerrilla war known as the Rhodesian Bush War or the Second Chimurenga.

The war lasted from 1964 until 1979 and was fought between the Rhodesian government and the black nationalist groups ZAPU (Zimbabwe African People's Union) and ZANU (Zimbabwe African National Union).`,
  },
  {
    title: 'Independence',
    subtitle: 'The birth of Zimbabwe',
    content: `Following the Lancaster House Agreement of 1979, the United Kingdom temporarily took control of Rhodesia as a British colony known as Southern Rhodesia. Free elections were held in February 1980, supervised by the British government and international observers.

ZANU, led by Robert Mugabe, won the elections, and on April 18, 1980, the country gained independence as the Republic of Zimbabwe with Mugabe as the first Prime Minister. The name "Zimbabwe" was adopted from the Shona term for the Great Zimbabwe ruins, meaning "houses of stone."

The early years of independence saw efforts to reconcile the country's racial groups and rebuild after the war. Zimbabwe initially prospered with a growing economy and improvements in education and healthcare.`,
  },
  {
    title: 'Modern Era',
    subtitle: 'Recent developments',
    content: `Robert Mugabe ruled Zimbabwe from 1980 to 2017, first as Prime Minister and then as President after a constitutional change in 1987. His later years in power were marked by economic challenges, controversial land reform programs, and political tensions.

In November 2017, following military intervention, Mugabe resigned, and Emmerson Mnangagwa became president. Mnangagwa was elected in the 2018 general election and has promised economic reforms and international re-engagement.

Today, Zimbabwe continues to work toward economic recovery and political stability while maintaining its rich cultural heritage and natural resources. The country faces challenges but also has significant potential for growth and development.`,
  },
];

const countryFacts = [
  {
    title: 'Geography & Climate',
    icon: (
      <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    content: `Zimbabwe is a landlocked country in southern Africa, bordered by South Africa, Botswana, Zambia, and Mozambique. The country has a total area of 390,757 square kilometers.

The climate is tropical, moderated by altitude. There are two distinct seasons: the rainy season (November to March) and the dry season (April to October).

Notable features include:
• The Eastern Highlands mountain range
• Victoria Falls on the Zambezi River
• The Great Dyke mineral belt
• Lake Kariba, one of the world's largest artificial lakes`,
  },
  {
    title: 'People & Culture',
    icon: (
      <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>
    ),
    content: `Zimbabwe's population is approximately 14.8 million people, with a rich cultural heritage represented by various ethnic groups:

• Shona (82% of the population)
• Ndebele (14%)
• Other ethnic groups (4%)

The country has 16 official languages, with English, Shona, and Ndebele being the most widely spoken. Zimbabwe's culture is expressed through:
• Traditional music and dance
• Sophisticated stone sculpture art
• Rich oral traditions and folklore
• Vibrant contemporary arts scene`,
  },
  {
    title: 'Economy & Resources',
    icon: (
      <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    content: `Zimbabwe possesses abundant natural resources and a diverse economy:

Key economic sectors:
• Mining (gold, platinum, diamonds)
• Agriculture (tobacco, cotton, coffee)
• Tourism
• Manufacturing

Natural resources:
• Over 40 different minerals
• Rich agricultural land
• Diverse wildlife
• Victoria Falls and other tourist attractions

The country is working to modernize its economy while preserving its natural heritage.`,
  },
];

const quickFacts = [
  { label: 'Time zone', value: 'UTC+2', note: 'Central Africa Time' },
  { label: 'Currency', value: 'USD', note: 'Widely accepted' },
  { label: 'Languages', value: '16', note: 'English, Shona, Ndebele' },
  { label: 'Population', value: '14.8M', note: '2023 estimate' },
];

function HistoryBody({ text }) {
  return (
    <div className="space-y-4">
      {text.split('\n\n').map((paragraph, index) => (
        <p key={index} className="text-[0.9375rem] leading-7 text-ink-soft">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

function FactBody({ text, expanded }) {
  const blocks = text.split('\n\n');
  const visible = expanded ? blocks : blocks.slice(0, 1);

  return (
    <div className="mt-4 space-y-4">
      {visible.map((block, index) => {
        const lines = block.split('\n').filter(Boolean);
        const bullets = lines.filter((line) => line.startsWith('•'));
        const intro = lines.filter((line) => !line.startsWith('•'));

        if (bullets.length > 0) {
          return (
            <div key={index}>
              {intro.length > 0 && (
                <p className="text-sm leading-6 text-ink-soft">{intro.join(' ')}</p>
              )}
              <ul className="mt-2 space-y-1.5">
                {bullets.map((bullet) => (
                  <li key={bullet} className="flex gap-2 text-sm leading-6 text-ink-soft">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                    {bullet.replace('• ', '')}
                  </li>
                ))}
              </ul>
            </div>
          );
        }

        return (
          <p key={index} className="text-sm leading-6 text-ink-soft">
            {block}
          </p>
        );
      })}
    </div>
  );
}

export default function About() {
  const [activeTab, setActiveTab] = useState(0);
  const [expandedFacts, setExpandedFacts] = useState({});

  const toggleFact = (index) => {
    setExpandedFacts((current) => ({ ...current, [index]: !current[index] }));
  };

  const activeContent = aboutContent[activeTab];

  return (
    <Layout>
      <Seo
        title="About Zimbabwe"
        description="Learn about Zimbabwe's history, people, geography and culture."
      />

      <div className="pt-[72px]">
        <EditorialHero
          eyebrow="The country"
          title="About Zimbabwe."
          description="Ancient stone cities, a high plateau of wildlife and farmland, and 16 official languages — Zimbabwe is a country with layers."
          image="/images/home/savannah.jpg"
          imageAlt="A giraffe crossing the Zimbabwean savannah at golden hour"
        >
          <Link href="/attractions" className="btn-dark">
            Explore attractions
          </Link>
          <Link href="/getting-here" className="btn-outline">
            Plan a visit
          </Link>
        </EditorialHero>

        <section className="bg-white">
          <div className="wrap py-2">
            <FactStrip items={quickFacts} />
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <SectionHeading
              eyebrow="History"
              title="A long story, told in stone."
              description="Four moments that shaped the country — from the builders of Great Zimbabwe to the modern republic."
            />

            <div
              role="tablist"
              aria-label="Zimbabwe history"
              className="mt-8 grid grid-cols-2 gap-2 border-b border-[#ebe8e1] pb-3 sm:flex sm:gap-6 sm:pb-0"
            >
              {aboutContent.map((content, index) => (
                <button
                  key={content.title}
                  type="button"
                  role="tab"
                  id={`history-tab-${index + 1}`}
                  aria-selected={activeTab === index}
                  aria-controls={`history-panel-${index + 1}`}
                  onClick={() => setActiveTab(index)}
                  className={`rounded-full border px-4 py-2.5 text-sm font-medium transition sm:rounded-none sm:border-0 sm:border-b-2 sm:px-0 sm:pb-3 sm:pt-0 ${
                    activeTab === index
                      ? 'border-ink bg-ink text-white sm:bg-transparent sm:text-ink'
                      : 'border-[#e3dfd7] bg-white text-ink-muted hover:text-ink sm:border-transparent sm:bg-transparent'
                  }`}
                >
                  {content.title}
                </button>
              ))}
            </div>

            <div
              key={activeContent.title}
              id={`history-panel-${activeTab + 1}`}
              role="tabpanel"
              aria-labelledby={`history-tab-${activeTab + 1}`}
              className="mt-8 grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:gap-14"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#efede6]">
                <Image
                  src="/images/rock_painting.jpg"
                  alt="Ancient rock art in Zimbabwe"
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="eyebrow">{activeContent.subtitle}</p>
                <h3 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-[2rem]">
                  {activeContent.title}
                </h3>
                <div className="mt-5">
                  <HistoryBody text={activeContent.content} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section surface-warm border-y border-[#ebe8e1]">
          <div className="wrap">
            <SectionHeading
              eyebrow="At a glance"
              title="The country in three chapters."
              description="Landscape, people and economy — the context behind the places you will visit."
            />

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {countryFacts.map((fact, index) => {
                const expanded = Boolean(expandedFacts[index]);
                return (
                  <article
                    key={fact.title}
                    className="flex flex-col rounded-2xl border border-[#e3dfd7] bg-white p-6"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f1efe9] text-ink">
                      {fact.icon}
                    </span>
                    <h3 className="mt-5 text-lg font-medium tracking-[-0.02em]">
                      {fact.title}
                    </h3>
                    <div id={`fact-${index}`} className="flex-1">
                      <FactBody text={fact.content} expanded={expanded} />
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFact(index)}
                      aria-expanded={expanded}
                      aria-controls={`fact-${index}`}
                      className="mt-5 inline-flex items-center gap-1.5 self-start border-t border-[#f0ede7] pt-4 text-[0.8125rem] font-medium text-ink transition hover:text-accent"
                    >
                      {expanded ? 'Show less' : 'Read more'}
                      <ChevronDownIcon
                        className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="relative isolate overflow-hidden">
          <Image
            src="/images/home/hero.jpg"
            alt="Acacia trees on the Zimbabwean savannah at sunset"
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/25" aria-hidden="true" />
          <div className="wrap relative py-20 text-white sm:py-24">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-white/60">
              See it for yourself
            </p>
            <h2 className="display-sm mt-4 max-w-2xl text-white">
              The story is better in person.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/70">
              Browse the places that make Zimbabwe, or talk to us about putting
              a route together.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/attractions" className="btn-white">
                Browse attractions
                <ArrowUpRightIcon className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="btn border border-white/30 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
              >
                Talk to us
              </Link>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
