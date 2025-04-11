import Image from 'next/image';
import Link from 'next/link';
import { StarIcon } from '@heroicons/react/solid';

const attractions = [
  {
    id: 1,
    name: 'Victoria Falls Tour',
    image: '/images/tours/victoria-falls.jpg',
    price: 149,
    rating: 4.9,
    reviews: 128,
    category: 'Nature',
  },
  {
    id: 2,
    name: 'Hwange Safari Experience',
    image: '/images/tours/Hwange.jpg',
    price: 299,
    rating: 4.8,
    reviews: 96,
    category: 'Wildlife',
  },
  {
    id: 3,
    name: 'Great Zimbabwe Ruins',
    image: '/images/tours/Great-Zimbabwe.jpg',
    price: 89,
    rating: 4.7,
    reviews: 84,
    category: 'History',
  },
  {
    id: 4,
    name: 'Kariba Sunset Cruise',
    image: '/images/tours/Lake-Kariba.jpg',
    price: 129,
    rating: 4.8,
    reviews: 72,
    category: 'Adventure',
  },
];

export default function TopAttractions() {
  return (
    <section className="py-24 bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-200 sm:text-4xl">
            Top-Rated Attractions
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-xl text-gray-400">
            Discover our most popular tours and experiences
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-y-10 gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
          {attractions.map((attraction) => (
            <div
              key={attraction.id}
              className="group relative bg-gray-800 rounded-lg overflow-hidden hover:shadow-xl transition-shadow"
            >
              <div className="w-full aspect-w-3 aspect-h-2">
                <Image
                  src={attraction.image}
                  alt={attraction.name}
                  layout="fill"
                  objectFit="cover"
                  className="group-hover:scale-110 transition-transform duration-300"
                />
                {/* <div className="absolute top-4 right-4 px-2 py-1 bg-yellow-500 rounded text-sm font-semibold text-black">
                  {attraction.category}
                </div> */}
              </div>

              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-200 group-hover:text-yellow-500 transition-colors">
                  {attraction.name}
                </h3>

                <div className="mt-4 flex items-center">
                  <div className="flex items-center">
                    <StarIcon className="h-5 w-5 text-yellow-500" />
                    <span className="ml-1 text-sm font-medium text-gray-200">
                      {attraction.rating}
                    </span>
                  </div>
                  <span className="mx-2 text-gray-400">•</span>
                  <span className="text-sm text-gray-400">
                    {attraction.reviews} reviews
                  </span>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <div>
                    <span className="text-2xl font-bold text-yellow-500">
                      ${attraction.price}
                    </span>
                    <span className="text-sm text-gray-400 ml-1">
                      per person
                    </span>
                  </div>
                  <Link href={`/attractions/${attraction.id}`}>
                    <a className="inline-flex items-center px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-black font-medium rounded-lg transition-colors">
                      Book Now
                    </a>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href="/attractions">
            <a className="inline-flex items-center px-6 py-3 border border-yellow-500 text-base font-medium rounded-md text-yellow-500 hover:bg-yellow-500 hover:text-black transition-colors">
              View All Attractions
              <svg
                className="ml-2 w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </a>
          </Link>
        </div>
      </div>
    </section>
  );
}
