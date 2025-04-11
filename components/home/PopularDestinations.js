import Image from 'next/image';
import Link from 'next/link';

const destinations = [
  {
    name: 'Victoria Falls',
    image: '/images/tours/victoria-falls.jpg',
    description: 'Experience the world&apos;s largest waterfall',
    attractions: 12,
    rating: 4.9,
  },
  {
    name: 'Hwange National Park',
    image: '/images/tours/Hwange.jpg',
    description: 'Home to vast elephant herds',
    attractions: 8,
    rating: 4.8,
  },
  {
    name: 'Great Zimbabwe',
    image: '/images/tours/Great-Zimbabwe.jpg',
    description: 'Ancient ruins of a great civilization',
    attractions: 6,
    rating: 4.7,
  },
];

export default function PopularDestinations() {
  return (
    <section className="py-24 bg-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-200 sm:text-4xl">
            Popular Destinations
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-400">
            Discover Zimbabwe&apos;s most beloved tourist destinations
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <Link
              key={destination.name}
              href={`/destinations/${destination.name
                .toLowerCase()
                .replace(/\s+/g, '-')}`}
            >
              <a className="group relative block bg-gray-900 rounded-lg overflow-hidden">
                <div className="aspect-w-3 aspect-h-2">
                  <Image
                    src={destination.image}
                    alt={destination.name}
                    layout="fill"
                    objectFit="cover"
                    className="transform transition-transform duration-300 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-white">
                      {destination.name}
                    </h3>
                    <div className="flex items-center space-x-1">
                      <span className="text-yellow-400">★</span>
                      <span className="text-sm font-medium text-white">
                        {destination.rating}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-gray-300">
                    {destination.description}
                  </p>
                  <div className="mt-4 text-sm text-gray-300">
                    {destination.attractions} attractions
                  </div>
                </div>
              </a>
            </Link>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href="/destinations">
            <a className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-black bg-yellow-500 hover:bg-yellow-600 transition-colors">
              View All Destinations
              <svg
                className="ml-2 w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </a>
          </Link>
        </div>
      </div>
    </section>
  );
}
