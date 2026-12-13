import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import Image from 'next/image';
import { motion } from 'framer-motion';

const AirportCard = ({ airport }) => (
  <div
    className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl overflow-hidden 
                  hover:bg-neutral-700 transition-all duration-300 
                  hover:shadow-xl hover:shadow-yellow-500/5 
                  border border-transparent hover:border-yellow-500/10"
  >
    <div className="relative h-48">
      <Image
        src={airport.image}
        alt={airport.name}
        fill
        style={{ objectFit: "cover" }}
        className="transition-transform duration-700 group-hover:scale-110"
      />
    </div>
    <div className="p-6">
      <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
        {airport.name}
      </h3>
      <div className="text-gray-400 space-y-2">
        <p>
          Code: <span className="text-yellow-500">{airport.code}</span>
        </p>
        <p>Location: {airport.location}</p>
        <p>{airport.description}</p>
      </div>
      <div className="mt-6 pt-4 border-t border-neutral-700/50">
        <h4 className="text-sm font-medium text-yellow-500/80 mb-3">
          Airlines
        </h4>
        <div className="flex flex-wrap gap-2">
          {airport.airlines.map((airline) => (
            <span
              key={airline}
              className="inline-flex items-center px-3 py-1 rounded-full 
                       text-sm font-medium bg-yellow-500/10 text-yellow-500"
            >
              {airline}
            </span>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default function GettingHere() {
  const airports = [
    {
      name: 'Robert Gabriel Mugabe International Airport',
      code: 'HRE',
      location: 'Harare',
      description: 'Main international gateway, serving multiple airlines',
      airlines: [
        'Emirates',
        'Ethiopian Airlines',
        'Kenya Airways',
        'South African Airways',
      ],
      image:
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
    },
    {
      name: 'Victoria Falls International Airport',
      code: 'VFA',
      location: 'Victoria Falls',
      description: 'Gateway to Victoria Falls and safari destinations',
      airlines: ['British Airways', 'Fastjet', 'Kenya Airways'],
      image:
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
    },
    {
      name: 'Joshua Mqabuko Nkomo International Airport',
      code: 'BUQ',
      location: 'Bulawayo',
      description: "Serving Zimbabwe's second-largest city",
      airlines: ['Air Zimbabwe', 'Fastjet'],
      image:
        'https://res.cloudinary.com/deqtri7ja/image/upload/v1740668635/tourism/attractions/zpbxrt6unct0va70hfsy.jpg',
    },
  ];

  const borderPosts = [
    {
      name: 'Beitbridge',
      country: 'South Africa',
      hours: '24 hours',
      description: 'Main border crossing with South Africa',
    },
    {
      name: 'Chirundu',
      country: 'Zambia',
      hours: '24 hours',
      description: 'Key crossing point to Zambia',
    },
    // Add other border posts
  ];

  return (
    <PageTemplate
      title="Getting to Zimbabwe"
      description="Plan your journey to Zimbabwe"
    >
      {/* Hero Section */}
      <div className="relative bg-neutral-900/50 backdrop-blur-sm border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-100 mb-4">
              Getting to Zimbabwe
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Plan your journey with information about airports, border posts,
              and transportation
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="py-20"
        >
          {/* Air Travel Section */}
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
              Air Travel
            </span>
            <h2 className="text-4xl font-bold text-gray-200 mb-4">
              International Airports
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Zimbabwe is served by three major international airports,
              connecting you to destinations worldwide
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {airports.map((airport) => (
              <AirportCard key={airport.code} airport={airport} />
            ))}
          </div>

          {/* Border Posts Section */}
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
              Road Travel
            </span>
            <h2 className="text-4xl font-bold text-gray-200 mb-4">
              Border Posts
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Multiple entry points connecting Zimbabwe with neighboring
              countries
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-20">
            {borderPosts.map((post) => (
              <div
                key={post.name}
                className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                          hover:bg-neutral-700 transition-all duration-300 
                          hover:shadow-xl hover:shadow-yellow-500/5 
                          border border-transparent hover:border-yellow-500/10"
              >
                <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
                  {post.name}
                </h3>
                <div className="space-y-2 text-gray-400">
                  <p>
                    Country:{' '}
                    <span className="text-yellow-500">{post.country}</span>
                  </p>
                  <p>Hours: {post.hours}</p>
                  <p>{post.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Transport Options Section */}
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-sm font-medium mb-4">
              Local Transport
            </span>
            <h2 className="text-4xl font-bold text-gray-200 mb-4">
              Getting Around
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Choose from various transportation options to explore Zimbabwe
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {['Car Rental', 'Shuttle Services', 'Public Transport'].map(
              (option) => (
                <div
                  key={option}
                  className="group bg-neutral-800/50 backdrop-blur-sm rounded-xl p-6 
                          hover:bg-neutral-700 transition-all duration-300 
                          hover:shadow-xl hover:shadow-yellow-500/5 
                          border border-transparent hover:border-yellow-500/10"
                >
                  <h3 className="text-xl font-bold text-gray-200 mb-4 group-hover:text-yellow-500 transition-colors duration-300">
                    {option}
                  </h3>
                  <p className="text-gray-400">
                    {option === 'Car Rental' &&
                      'Available at all major airports and cities'}
                    {option === 'Shuttle Services' &&
                      'Regular transfers between major tourist destinations'}
                    {option === 'Public Transport' &&
                      'Buses and trains connecting major cities'}
                  </p>
                </div>
              )
            )}
          </div>
        </motion.section>
      </div>
    </PageTemplate>
  );
}
