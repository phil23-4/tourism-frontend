import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import Image from 'next/image';

const AirportCard = ({ airport }) => (
  <div className="flex flex-col h-full">
    <div className="relative h-48">
      <Image
        src={airport.image}
        alt={airport.name}
        layout="fill"
        objectFit="cover"
        className="transition-transform hover:scale-105"
      />
    </div>
    <div className="p-6 flex-1">
      <h3 className="text-xl font-semibold mb-2">{airport.name}</h3>
      <div className="text-sm text-gray-500 dark:text-gray-400 space-y-2">
        <p>Code: {airport.code}</p>
        <p>Location: {airport.location}</p>
        <p>{airport.description}</p>
      </div>
      <div className="mt-4">
        <h4 className="text-sm font-semibold mb-2">Airlines</h4>
        <div className="flex flex-wrap gap-2">
          {airport.airlines.map((airline) => (
            <span
              key={airline}
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-200 text-gray-900"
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
      description="Plan your journey to Zimbabwe - Find information about airports, visa requirements, and transportation options for your travel to Zimbabwe."
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="prose prose-lg dark:prose-invert max-w-none">
          <section className="mb-16">
            <h1 className="text-4xl font-bold mb-8">Getting to Zimbabwe</h1>

            <div className="rounded-lg p-6 mb-12">
              <p className="text-lg mb-4">
                Zimbabwe is easily accessible by air and road, with multiple
                international airports and well-maintained border posts
                connecting to neighboring countries.
              </p>
            </div>
          </section>

          <section className="mb-16" id="by-air">
            <h2 className="text-3xl font-semibold mb-6">By Air</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {airports.map((airport) => (
                <AirportCard key={airport.code} airport={airport} />
              ))}
            </div>
          </section>

          <section className="mb-12">
            <h2 className="text-2xl font-semibold mb-4">By Road</h2>
            <div className="p-6 rounded-lg mb-6">
              <h3 className="text-xl font-semibold mb-2">Border Posts</h3>
              <ul className="list-disc pl-6">
                {borderPosts.map((post) => (
                  <li key={post.name}>
                    {post.name} ({post.country}) - {post.hours} -{' '}
                    {post.description}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="mb-12">
            <h2 className="text-2xl font-semibold mb-4">Transport Options</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-4 border border-gray-200 rounded-lg">
                <h3 className="text-xl font-semibold mb-2">Car Rental</h3>
                <p>Available at all major airports and cities</p>
              </div>
              <div className="p-4 border border-gray-200 rounded-lg">
                <h3 className="text-xl font-semibold mb-2">Shuttle Services</h3>
                <p>Regular transfers between major tourist destinations</p>
              </div>
              <div className="p-4 border border-gray-200 rounded-lg">
                <h3 className="text-xl font-semibold mb-2">Public Transport</h3>
                <p>Buses and trains connecting major cities</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </PageTemplate>
  );
}
