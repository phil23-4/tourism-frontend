import Image from 'next/image';
import { motion } from 'framer-motion';
import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import { useState } from 'react';
import {
  GlobeAltIcon,
  LightBulbIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  AcademicCapIcon,
  ChartBarIcon,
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
    image: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1745324904/harare-international_mgjcvb.jpg',
  },
  {
    title: 'Natural Resources',
    subtitle: 'Abundant Mineral and Agricultural Wealth',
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
    image: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744446810/wildlife-safari_gta6oh.jpg',
  },
  {
    title: 'Investment Benefits',
    subtitle: 'Attractive Investment Framework',
    content: `Zimbabwe offers numerous advantages and incentives for investors looking to establish or expand their business operations in the country.

Key Investment Benefits:
• 100% ownership of investments permitted in most sectors
• Free repatriation of capital and dividends
• Double Taxation Agreements with several countries
• Export Processing Zone incentives
• Duty-free import of capital equipment

Additional Advantages:
• Investment protection guarantees
• Access to regional and international markets
• Special Economic Zones with tax incentives
• One-stop investment facilitation center`,
    image: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1745323974/Website-Banner-1600-x-700-px-25_apv7ia_shfsgw.jpg',
  },
];

const quickFacts = [
  {
    title: 'Market Access',
    value: '300M+',
    subtitle: 'Regional Consumer Base',
    icon: GlobeAltIcon,
  },
  {
    title: 'Natural Resources',
    value: '40+',
    subtitle: 'Types of Minerals',
    icon: LightBulbIcon,
  },
  {
    title: 'Literacy Rate',
    value: '94%',
    subtitle: 'Skilled Workforce',
    icon: AcademicCapIcon,
  },
  {
    title: 'Investment Return',
    value: '100%',
    subtitle: 'Profit Repatriation',
    icon: CurrencyDollarIcon,
  },
];

const investmentSectors = [
  {
    title: 'Mining & Minerals',
    content: `Zimbabwe has one of the largest deposits of platinum and chromium resources in the world. The country is rich in gold, diamonds, lithium, and various other minerals.`,
    icon: '🏔️',
  },
  {
    title: 'Agriculture',
    content: `The agricultural sector benefits from rich soils, favorable climate, and sophisticated farming systems, making it ideal for various crops and livestock.`,
    icon: '🌾',
  },
  {
    title: 'Manufacturing',
    content: `A well-developed manufacturing sector with opportunities in food processing, textiles, chemicals, and metal products.`,
    icon: '🏭',
  },
  {
    title: 'Tourism',
    content: `Home to Victoria Falls and diverse wildlife, Zimbabwe offers significant opportunities in hospitality and tourism infrastructure development.`,
    icon: '🏞️',
  },
  {
    title: 'Infrastructure',
    content: `Major development opportunities in energy, transportation, telecommunications, and urban development projects.`,
    icon: '🏗️',
  },
  {
    title: 'Technology',
    content: `Growing ICT sector with opportunities in digital infrastructure, software development, and tech services.`,
    icon: '💻',
  },
];

// Add QuickFact component from about.js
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

export default function WhyInvest() {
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
      title="Why Invest in Zimbabwe"
      description="Discover the investment opportunities and advantages of doing business in Zimbabwe"
    >
      {/* Hero Section */}
      <div className="relative bg-neutral-900/50 backdrop-blur-sm border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-100 mb-4">
              Why Invest in Zimbabwe
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              A land of opportunities with abundant resources and strategic
              advantages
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
                Investment Overview
              </span>
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Quick Facts
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Key statistics about Zimbabwe&apos;s investment landscape
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {quickFacts.map((fact) => (
                <QuickFact
                  key={fact.title}
                  title={fact.title}
                  value={fact.value}
                  subtitle={fact.subtitle}
                  icon={fact.icon}
                />
              ))}
            </div>
          </div>

          {/* Investment Content Tabs */}
          {/* Copy the tab navigation and content structure from about.js */}
          {/* Use investmentContent array instead of investmentContent */}
          <div className="mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Reasons to Invest in Zimbabwe{' '}
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Zimbabwe is a country rich in mineral resources, good
                transportation networks and a skilled labour force.{' '}
              </p>
            </div>

            {/* Tab Nav */}
            <nav
              className="max-w-6xl mx-auto flex flex-col sm:flex-row gap-4"
              aria-label="Tabs"
              role="tablist"
            >
              {investmentContent.map((content, index) => (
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
                    ${
                      activeTab === index
                        ? 'opacity-100'
                        : 'group-hover:opacity-50'
                    }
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
              {investmentContent.map((content, index) => (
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

          {/* Investment Sectors Grid */}
          <div className="py-16">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-200 mb-4">
                Key Investment Sectors
              </h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Explore the diverse sectors offering investment opportunities
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {investmentSectors.map((sector) => (
                <div
                  key={sector.title}
                  className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                           hover:bg-neutral-700 transition-all duration-300 
                           hover:shadow-xl hover:shadow-yellow-500/5 
                           border border-transparent hover:border-yellow-500/10"
                >
                  <span className="text-4xl mb-4 block">{sector.icon}</span>
                  <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
                    {sector.title}
                  </h3>
                  <p className="text-gray-300 group-hover:text-gray-200 transition-colors duration-300">
                    {sector.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      </div>
    </PageTemplate>
  );
}
