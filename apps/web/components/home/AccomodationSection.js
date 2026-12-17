import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import ImageOverlayCard from './cards/ImageOverlayCard';

const accomodations = [
  {
    id: 1,
    attractionName: 'Hwange Safari Lodge',
    description: 'Located on the border of Hwange National Park',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744655741/Hwange-Safari-Lodge-770x768_pmcxpx.jpg',
    href: '/contact',
  },
  {
    id: 2,
    attractionName: 'Illala Lodge',
    description: 'Luxury accommodation near Victoria Falls',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744655361/Illala-Lodge-770x683_womsga.jpg',
    href: '/contact',
  },
  {
    id: 3,
    attractionName: 'Bumi Hills Safari Lodge',
    description: 'Set within the secluded hills of northern Zimbabwe',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744656212/AF1QipP05aehquwsvPuBznw04UkAPKIf1A7IECPsvFmb_s680-w680-h510_z2ikd3.jpg',
    href: '/contact',
  },
  {
    id: 4,
    attractionName: 'The Elephant Camp',
    description: 'Luxury tented camp near Victoria Falls',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744656477/DJI_0020_bd6a6i.jpg',
    href: '/contact',
  },
];

export default function PopularStays() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center">
        <p className="text-gray-200 tracking-wide mt-12 text-lg lg:text-4xl font-bold">
          Where to stay
        </p>
        <Link href="/contact" className="group px-8 py-4 mt-12  text-white text-sm hover:text-yellow-300 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 overflow-hidden">
            <span className="transform transition-transform duration-300 group-hover:translate-x-1">
              Explore Accomodations
            </span>
            <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
          </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mt-8">
        {accomodations.map((destination, index) => (
          <ImageOverlayCard
            key={destination.id || index}
            item={destination}
            index={index}
            font="large"
            tag={'Featured'}
          />
        ))}
      </div>
    </div>
  );
}
