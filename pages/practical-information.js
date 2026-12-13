import PageTemplate from '../components/common/PageTemplate/PageTemplate';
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
import Image from 'next/image';

const InfoCard = ({ title, icon: Icon, description }) => (
  <div className="relative overflow-hidden group">
    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70 z-10"></div>
    <div className="aspect-w-16 aspect-h-9">
      <Image
        src="https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg"
        alt={title}
        fill
        style={{ objectFit: "cover" }}
        className="group-hover:scale-110 transition-transform duration-300"
      />
    </div>
    <div className="absolute bottom-0 left-0 right-0 p-6 z-20">
      <div className="flex items-center gap-3 text-white">
        <Icon className="h-6 w-6" />
        <h3 className="text-xl font-semibold">{title}</h3>
      </div>
      <p className="text-gray-200 mt-2 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        {description}
      </p>
    </div>
  </div>
);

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

export default function PracticalInformation() {
  const infoCards = [
    {
      title: 'General Information',
      icon: GlobeAltIcon,
      description:
        "Essential details about Zimbabwe's location, climate, and culture",
    },
    {
      title: 'Time Zone',
      icon: ClockIcon,
      description: 'Zimbabwe operates on Central African Time (CAT, UTC+2)',
    },
    {
      title: 'Currency',
      icon: CurrencyDollarIcon,
      description: 'Information about accepted currencies and payment methods',
    },
    {
      title: 'Climate',
      icon: SunIcon,
      description: 'Seasonal weather patterns and best times to visit',
    },
    {
      title: 'Emergency Contacts',
      icon: PhoneIcon,
      description: 'Important phone numbers and emergency services',
    },
    {
      title: 'Electricity',
      icon: BoltIcon,
      description: 'Power supply information and plug types',
    },
    {
      title: 'Health & Safety',
      icon: ShieldCheckIcon,
      description: 'Essential health and safety guidelines for visitors',
    },
    {
      title: 'Communication',
      icon: InformationCircleIcon,
      description: 'Phone, internet, and postal services information',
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

  return (
    <PageTemplate
      title="Practical Information | Visit Zimbabwe"
      description="Essential information for planning your trip to Zimbabwe"
    >
      {/* Hero Section */}
      <div className="relative h-[60vh] mb-16">
        <Image
          src="https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg"
          alt="Zimbabwe Landscape"
          fill
          style={{ objectFit: "cover" }}
          priority
        />
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <div className="text-center text-white">
            <h1 className="text-5xl font-bold mb-4">Practical Information</h1>
            <p className="text-xl max-w-2xl mx-auto">
              Everything you need to know for a smooth and enjoyable stay in
              Zimbabwe
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {infoCards.map((card) => (
            <InfoCard key={card.title} {...card} />
          ))}
        </div>

        {/* Quick Facts */}
        <div className="mt-16 rounded-lg p-8 text-gray-300">
          <h2 className="text-2xl font-semibold mb-6 text-gray-200">
            Quick Facts
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-medium mb-2">Best Time to Visit</h3>
              <p className="text-sm text-gray-200">
                April to October (Dry Season)
                <br />
                Perfect for wildlife viewing
              </p>
            </div>
            <div>
              <h3 className="font-medium mb-2">Visa Requirements</h3>
              <p className="text-sm text-gray-200">
                Available on arrival for many countries
                <br />
                Check eligibility before travel
              </p>
            </div>
            <div>
              <h3 className="font-medium mb-2">Languages</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                English (Official)
                <br />
                Shona and Ndebele widely spoken
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageTemplate>
  );
}
