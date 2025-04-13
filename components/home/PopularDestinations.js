import { ArrowRightIcon } from '@heroicons/react/outline';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';

const destinations = [
  {
    id: 1,
    name: 'Victoria Falls',
    description: "Experience one of the world's largest waterfalls",
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1740931326/tourism/attractions/njmwkkfxblqx9osfungb.jpg',
    href: '/attractions/victoria-falls-zimbabwe',
  },
  {
    id: 2,
    name: 'Hwange National Park',
    description: 'Home to over 100 species of mammals',
    image:
      'https://res.cloudinary.com/deqtri7ja/image/upload/v1744457638/safari-5_na4lgc.jpg',
    href: '/attractions/hwange',
  },
  {
    id: 3,
    name: 'Great Zimbabwe',
    description: 'Ancient ruins of a remarkable civilization',
    image: 'https://res.cloudinary.com/deqtri7ja/image/upload/v1744446813/great-zimbabwe_uhtbrd.jpg',
    href: '/attractions/great-zimbabwe',
  },
];

export default function PopularDestinations() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center">
        <p className="text-gray-200 tracking-wide mt-12 text-lg lg:text-4xl font-bold">
          Where to go
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
        {destinations.map((destination, index) => (
          <motion.div
            key={destination.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.2 }}
            className="group relative overflow-hidden rounded-2xl"
          >
            <div className="aspect-w-3 aspect-h-4">
              <Image
                src={destination.image}
                alt={destination.name}
                layout="fill"
                objectFit="cover"
                className="transition-transform duration-300 group-hover:scale-110"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6">
              <h3 className="text-2xl font-bold text-white mb-2">
                {destination.name}
              </h3>
              <p className="text-gray-200 mb-4">{destination.description}</p>
              <Link href={destination.href}>
                <a className="inline-flex gap-2 items-center text-white font-medium">
                  Explore
                  <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                </a>
              </Link>
            </div>
          </motion.div>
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
