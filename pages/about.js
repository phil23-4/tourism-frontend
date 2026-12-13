import Image from 'next/image';
import { motion } from 'framer-motion';
import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import { useState } from 'react';
import {
  InformationCircleIcon,
  ClockIcon,
  SunIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
  PhoneIcon,
  BoltIcon,
  ShieldCheckIcon,
  UsersIcon, // Add this import
} from '@heroicons/react/24/outline';

const aboutContent = [
  {
    title: 'Ancient Zimbabwe',
    subtitle: 'Early civilizations and kingdoms',
    content: `The area now known as Zimbabwe was once the site of many sophisticated African states. The most impressive was the Kingdom of Great Zimbabwe, which flourished from the 11th to the 15th century and left behind the remarkable stone structures of Great Zimbabwe.

Great Zimbabwe was the capital of the Kingdom of Zimbabwe during the country's Late Iron Age. The monument was constructed between the 11th and 15th centuries and at its peak, could have housed up to 18,000 people.

The Rozvi Empire, which succeeded Great Zimbabwe, was defeated in the early 19th century by invading Nguni peoples from present-day South Africa. By the 1880s, European colonizers arrived in the region.`,
    icon: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
  },
  {
    title: 'Colonial Period',
    subtitle: 'British colonization and Rhodesia',
    content: `In the late 19th century, the British South Africa Company, led by Cecil Rhodes, colonized the region. The territory was named "Rhodesia" after Rhodes and was administered by his company. In 1923, the company's administration ended, and the territory became a self-governing British colony.

In 1965, the white minority government, led by Ian Smith, unilaterally declared independence from Britain, creating Rhodesia as an unrecognized state. This led to international sanctions and a prolonged guerrilla war known as the Rhodesian Bush War or the Second Chimurenga.

The war lasted from 1964 until 1979 and was fought between the Rhodesian government and the black nationalist groups ZAPU (Zimbabwe African People's Union) and ZANU (Zimbabwe African National Union).`,
    icon: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
  },
  {
    title: 'Independence',
    subtitle: 'The birth of Zimbabwe',
    content: `Following the Lancaster House Agreement of 1979, the United Kingdom temporarily took control of Rhodesia as a British colony known as Southern Rhodesia. Free elections were held in February 1980, supervised by the British government and international observers.

ZANU, led by Robert Mugabe, won the elections, and on April 18, 1980, the country gained independence as the Republic of Zimbabwe with Mugabe as the first Prime Minister. The name "Zimbabwe" was adopted from the Shona term for the Great Zimbabwe ruins, meaning "houses of stone."

The early years of independence saw efforts to reconcile the country's racial groups and rebuild after the war. Zimbabwe initially prospered with a growing economy and improvements in education and healthcare.`,
    icon: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
  },
  {
    title: 'Modern Era',
    subtitle: 'Recent developments',
    content: `Robert Mugabe ruled Zimbabwe from 1980 to 2017, first as Prime Minister and then as President after a constitutional change in 1987. His later years in power were marked by economic challenges, controversial land reform programs, and political tensions.

In November 2017, following military intervention, Mugabe resigned, and Emmerson Mnangagwa became president. Mnangagwa was elected in the 2018 general election and has promised economic reforms and international re-engagement.

Today, Zimbabwe continues to work toward economic recovery and political stability while maintaining its rich cultural heritage and natural resources. The country faces challenges but also has significant potential for growth and development.`,
    icon: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
  },
];

const countryFacts = [
  {
    title: 'Geography & Climate',
    icon: (
      <svg
        className="w-8 h-8"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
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
      <svg
        className="w-8 h-8"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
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
      <svg
        className="w-8 h-8"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
    content: `Zimbabwe possesses abundant natural resources and a diverse economy:

Key Economic Sectors:
• Mining (gold, platinum, diamonds)
• Agriculture (tobacco, cotton, coffee)
• Tourism
• Manufacturing

Natural Resources:
• Over 40 different minerals
• Rich agricultural land
• Diverse wildlife
• Victoria Falls and other tourist attractions

The country is working to modernize its economy while preserving its natural heritage.`,
  },
];

const quickFacts = [
  {
    title: 'Time Zone',
    value: 'UTC+2',
    subtitle: 'Central African Time (CAT)',
    icon: ClockIcon,
  },
  {
    title: 'Currency',
    value: 'USD',
    subtitle: 'US Dollar widely accepted',
    icon: CurrencyDollarIcon,
  },
  {
    title: 'Languages',
    value: '16',
    subtitle: 'English, Shona & Ndebele primary',
    icon: GlobeAltIcon,
  },
  {
    title: 'Population',
    value: '14.8M',
    subtitle: '2023 estimate',
    icon: UsersIcon, // Add this to imports
  },
];

const QuickFact = ({ title, value, subtitle, icon: Icon }) => (
  <div
    className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                  hover:bg-neutral-700 transition-all duration-300 
                  hover:shadow-xl hover:shadow-yellow-500/5 
                  border border-transparent hover:border-yellow-500/10"
  >
    <div className="flex items-center gap-3 mb-4">
      <Icon className="h-6 w-6 text-yellow-500 group-hover:scale-110 transition-transform duration-300" />
      <h3 className="text-lg font-medium text-gray-200">{title}</h3>
    </div>
    <div className="space-y-2">
      <p className="text-2xl font-bold text-yellow-500">{value}</p>
      <p className="text-sm text-gray-400">{subtitle}</p>
    </div>
  </div>
);

export default function About() {
  const [activeTab, setActiveTab] = useState(0);
  const [expandedCards, setExpandedCards] = useState({});

  const toggleCard = (index) => {
    setExpandedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <PageTemplate
      title="About Zimbabwe"
      description="Learn about Zimbabwe's history, people and culture"
    >
      {/* Hero Section */}
      <div className="relative bg-neutral-900/50 backdrop-blur-sm border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-100 mb-4">
              About Zimbabwe
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Discover the rich history, diverse culture, and natural beauty of
              Zimbabwe
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="py-20"
        >
          {/* Quick Facts Section */}
          <div className="py-16">
            <div className="text-center mb-12">
              <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
                At a Glance
              </span>
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Quick Facts
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Essential information about Zimbabwe at your fingertips
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {quickFacts.map((fact) => (
                <QuickFact key={fact.title} {...fact} />
              ))}
            </div>
          </div>

          {/* History Section */}
          {/* History */}
          <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                History{' '}
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Explore the key events and periods that have shaped
                Zimbabwe&apos;s past and present .{' '}
              </p>
            </div>

            {/* Tab Nav */}
            <nav
              className="max-w-6xl mx-auto flex flex-col sm:flex-row gap-4"
              aria-label="Tabs"
              role="tablist"
            >
              {aboutContent.map((content, index) => (
                <button
                  key={content.title}
                  type="button"
                  className={`
        relative overflow-hidden group flex items-center gap-3
        px-6 py-4 rounded-xl transition-all duration-300
        ${
          activeTab === index
            ? 'bg-neutral-800 text-yellow-500'
            : 'hover:bg-neutral-800/50 text-gray-400 hover:text-gray-200'
        }
      `}
                  onClick={() => setActiveTab(index)}
                  aria-selected={activeTab === index}
                  aria-controls={`tabs-with-card-${index + 1}`}
                  role="tab"
                >
                  {/* Background Gradient */}
                  <div
                    className={`
          absolute inset-0 bg-gradient-to-r from-yellow-500/10 to-transparent
          opacity-0 transition-opacity duration-300
          ${activeTab === index ? 'opacity-100' : 'group-hover:opacity-50'}
        `}
                  />

                  {/* Icon */}
                  <div className="relative z-10">
                    {' '}
                    <svg
                      className="shrink-0 hidden sm:block size-7 hs-tab-active:text-yellow-600 text-gray-800 dark:hs-tab-active:text-yellow-500 dark:text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 5.5A3.5 3.5 0 0 1 8.5 2H12v7H8.5A3.5 3.5 0 0 1 5 5.5z" />
                      <path d="M12 2h3.5a3.5 3.5 0 1 1 0 7H12V2z" />
                      <path d="M12 12.5a3.5 3.5 0 1 1 7 0 3.5 3.5 0 1 1-7 0z" />
                      <path d="M5 19.5A3.5 3.5 0 0 1 8.5 16H12v3.5a3.5 3.5 0 1 1-7 0z" />
                      <path d="M5 12.5A3.5 3.5 0 0 1 8.5 9H12v7H8.5A3.5 3.5 0 0 1 5 12.5z" />
                    </svg>
                  </div>

                  {/* Text */}
                  <div className="relative z-10 text-left">
                    <p className="font-semibold">{content.title}</p>
                  </div>
                </button>
              ))}
            </nav>
            {/* End Tab Nav */}

            {/* Tab Content */}
            <div className="mt-12 md:mt-16">
              {aboutContent.map((content, index) => (
                <div
                  key={content.title}
                  id={`tabs-with-card-${index + 1}`}
                  role="tabpanel"
                  aria-labelledby={`tabs-with-card-item-${index + 1}`}
                  className={activeTab !== index ? 'hidden' : ''}
                >
                  <div className="max-w-4xl mx-auto">
                    <div className="grid md:grid-cols-2 gap-8 items-start">
                      <div className="relative h-64 overflow-hidden rounded-lg group">
                        <Image
                          src={content.image}
                          alt={content.title}
                          fill
                          style={{ objectFit: "cover" }}
                          className="transition-transform duration-700 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center">
                          <span className="text-white text-lg font-medium">
                            View larger image
                          </span>
                        </div>
                      </div>
                      <div className="space-y-6">
                        <div className="space-y-3">
                          <h3 className="text-3xl font-bold text-gray-200 hover:text-yellow-500 transition-colors duration-300">
                            {content.title}
                          </h3>
                          <h4 className="text-xl font-semibold text-yellow-500/80">
                            {content.subtitle}
                          </h4>
                        </div>
                        <div className="prose prose-lg dark:prose-invert max-w-none">
                          {content.content.split('\n\n').map((paragraph, i) => (
                            <div key={i} className="group space-y-4">
                              <p
                                className="text-base text-gray-300 leading-relaxed 
                                           group-hover:text-gray-100 transition-colors duration-300"
                              >
                                {paragraph
                                  .split(
                                    /([0-9]{4}|[0-9]{2}(?:th|st|nd|rd) century|\([^)]+\))/
                                  )
                                  .map((text, j) => {
                                    const isDate =
                                      /([0-9]{4}|[0-9]{2}(?:th|st|nd|rd) century)/.test(
                                        text
                                      );
                                    const isParenthetical = /^\([^)]+\)$/.test(
                                      text
                                    );
                                    return isDate ? (
                                      <span
                                        key={j}
                                        className="text-yellow-500 font-semibold"
                                      >
                                        {text}
                                      </span>
                                    ) : isParenthetical ? (
                                      <span
                                        key={j}
                                        className="text-gray-400 italic"
                                      >
                                        {text}
                                      </span>
                                    ) : (
                                      <span key={j}>{text}</span>
                                    );
                                  })}
                              </p>
                              {i === 0 && (
                                <div className="h-px w-full bg-gradient-to-r from-yellow-500/20 via-gray-600 to-transparent my-8" />
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="flex space-x-4 pt-4">
                          <button className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 transition-colors duration-300 rounded-lg text-white text-sm font-medium">
                            Learn More
                          </button>
                          <button className="px-4 py-2 border border-gray-600 hover:border-yellow-500 transition-colors duration-300 rounded-lg text-gray-300 hover:text-yellow-500 text-sm font-medium">
                            View Timeline
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {/* End Tab Content */}
          </div>
          {/* End History */}
          {/* Country Facts Section */}

          {/* Country Facts */}
          <div className="py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-12">
                <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
                  Discover Zimbabwe
                </span>
                <h2 className="text-4xl font-bold text-gray-200 mb-4">
                  Country Facts
                </h2>
                <p className="text-gray-400 max-w-2xl mx-auto">
                  Explore the diverse landscape, rich culture, and abundant
                  resources that make Zimbabwe unique
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {countryFacts.map((fact, index) => (
                  <div
                    key={fact.title}
                    className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                               hover:bg-neutral-700 transition-all duration-300 
                               hover:shadow-xl hover:shadow-yellow-500/5 
                               border border-transparent hover:border-yellow-500/10"
                  >
                    <div className="text-yellow-500 mb-4 transform group-hover:scale-110 transition-transform duration-300">
                      {fact.icon}
                    </div>
                    <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
                      {fact.title}
                    </h3>
                    <div
                      className={`prose prose-sm dark:prose-invert overflow-hidden transition-all duration-500 ${
                        expandedCards[index]
                          ? 'max-h-[1000px]'
                          : 'max-h-[150px]'
                      }`}
                    >
                      {fact.content.split('\n\n').map((paragraph, i) => (
                        <div
                          key={i}
                          className={`mb-4 transition-opacity duration-500 ${
                            !expandedCards[index] && i > 0
                              ? 'opacity-0 h-0 overflow-hidden'
                              : 'opacity-100'
                          }`}
                        >
                          {paragraph.includes('•') ? (
                            <>
                              <p className="text-sm font-medium text-yellow-500/80 mb-2">
                                {paragraph.split('\n')[0]}
                              </p>
                              <ul className="list-none space-y-2">
                                {paragraph
                                  .split('\n')
                                  .slice(1)
                                  .map((item, j) => (
                                    <li
                                      key={j}
                                      className="flex items-center space-x-2 text-gray-300 hover:text-yellow-500 
                                             transition-colors duration-300 group/item"
                                    >
                                      <span
                                        className="h-1.5 w-1.5 rounded-full bg-yellow-500/50 
                                                   group-hover/item:bg-yellow-500 transition-colors duration-300"
                                      />
                                      <span className="text-sm">
                                        {item.replace('• ', '')}
                                      </span>
                                    </li>
                                  ))}
                              </ul>
                            </>
                          ) : (
                            <p className="text-gray-300 group-hover:text-gray-200 transition-colors duration-300">
                              {paragraph.split(/([0-9,]+)/).map((text, j) => {
                                const isNumber = /^[0-9,]+$/.test(text);
                                return isNumber ? (
                                  <span
                                    key={j}
                                    className="text-yellow-500 font-medium"
                                  >
                                    {text}
                                  </span>
                                ) : (
                                  <span key={j}>{text}</span>
                                );
                              })}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 pt-4 border-t border-neutral-700/50">
                      <button
                        onClick={() => toggleCard(index)}
                        className="text-sm text-yellow-500/80 hover:text-yellow-500 
                                       flex items-center space-x-2 group/button"
                      >
                        <span>
                          {expandedCards[index] ? 'Show less' : 'Learn more'}
                        </span>
                        <svg
                          className={`w-4 h-4 transform transition-transform duration-300 ${
                            expandedCards[index]
                              ? 'rotate-180'
                              : 'group-hover/button:translate-x-1'
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d={
                              expandedCards[index]
                                ? 'M19 9l-7 7-7-7'
                                : 'M9 5l7 7-7 7'
                            }
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {/* End Country Facts */}
        </motion.section>
      </div>
    </PageTemplate>
  );
}
