import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import ImageOverlayCard from './cards/ImageOverlayCard';

// Rendered only when the API is unreachable at build time.
const fallbackDestinations = [
  {
    id: 1,
    attractionName: 'Victoria Falls',
    description: "Experience one of the world's largest waterfalls",
    image: {
      url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1740931326/tourism/attractions/njmwkkfxblqx9osfungb.jpg',
    },
    href: '/attractions/victoria-falls',
  },
  {
    id: 2,
    attractionName: 'Hwange National Park',
    description: 'Home to over 100 species of mammals',
    image: {
      url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457638/safari-5_na4lgc.jpg',
    },
    href: '/attractions/hwange-main-camp',
  },
  {
    id: 3,
    attractionName: 'Great Zimbabwe',
    description: 'Ancient ruins of a remarkable civilization',
    image: {
      url: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744446813/great-zimbabwe_uhtbrd.jpg',
    },
    href: '/attractions/great-zimbabwe-ruins',
  },
];

export default function PopularDestinations({ destinations = [] }) {
  const cards = destinations.length
    ? destinations.slice(0, 3).map((destination) => ({
        id: destination.id,
        attractionName: destination.name,
        description: destination.summary || '',
        image: destination.cover?.url || '/images/hero.svg',
        href: `/attractions?destination=${destination.id}`,
      }))
    : fallbackDestinations.map((destination) => ({
        id: destination.id,
        attractionName: destination.attractionName,
        description: destination.description,
        image: destination.image.url,
        href: destination.href,
      }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center">
        <p className="text-gray-200 tracking-wide mt-12 text-lg lg:text-4xl font-bold">
          Where to go
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
        {cards.map((card, index) => (
          <ImageOverlayCard
            item={card}
            key={card.id}
            index={index}
            tag={'Popular'}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <p className="text-gray-200 my-12 text-xs lg:text-xl font-medium">
          Not finding what you&apos;re looking for?
        </p>
        <Link href="/attractions">
          <a className="group px-4 lg:px-8 py-2 lg:py-4 my-12 bg-yellow-300 text-sm lg:text-base text-black rounded-lg font-medium hover:bg-yellow-200 transition-all duration-300 flex items-center gap-1 lg:gap-2 overflow-hidden">
            <span className="transform transition-transform duration-300 group-hover:translate-x-1">
              Discover More
            </span>
            <ArrowRightIcon className="w-4 h-4 lg:w-5 lg:h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
          </a>
        </Link>
      </div>
    </div>
  );
}
