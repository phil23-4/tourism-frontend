import { motion } from 'framer-motion';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import { ArrowRightIcon, CalendarIcon } from '@heroicons/react/outline';

export default function Home() {
  return (
    <Layout isTransparent={true}>
      <Head>
        <title>Visit Zimbabwe | Your Ultimate Travel Companion</title>
      </Head>

      <main>
        {/* Hero Section */}
        <section className="relative h-screen flex items-center">
          <div className="absolute inset-0">
            <video
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            >
              <source src="/videos/hero-bg.mp4" type="video/mp4" />
            </video>
            <div className="absolute inset-0 bg-black/50" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="max-w-3xl"
            >
              <h1 className="text-5xl md:text-7xl font-bold text-white mb-6">
                Discover Zimbabwe&apos;s Hidden Treasures
              </h1>
              <p className="text-xl text-gray-200 mb-8">
                Plan your perfect adventure with local experts and create
                memories that last a lifetime.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/tours">
                  <a className="group px-8 py-4 bg-white text-black rounded-lg font-medium hover:bg-gray-200 transition-all duration-300 flex items-center gap-2 overflow-hidden">
                    <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                      Explore Tours
                    </span>
                    <ArrowRightIcon className="w-5 h-5 transform rotate-[-45deg] transition-transform duration-300 group-hover:rotate-0 group-hover:translate-x-1" />
                  </a>
                </Link>
                <Link href="/contact">
                  <a className="group px-8 py-4 border-2 border-white text-white rounded-lg font-medium hover:bg-white hover:text-black transition-all duration-300 flex items-center gap-2 overflow-hidden">
                    <span className="transform transition-transform duration-300 group-hover:translate-x-1">
                      Plan Your Trip
                    </span>
                    <CalendarIcon className="w-5 h-5 transform transition-all duration-300 group-hover:rotate-12" />
                  </a>
                </Link>
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ repeat: Infinity, duration: 2.5 }}
              className="text-white text-center"
            >
              <p className="text-sm font-medium mb-2">Scroll to explore</p>
              <svg
                className="w-6 h-6 mx-auto"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                />
              </svg>
            </motion.div>
          </div>
        </section>

        {/* Featured Destinations */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-gray-900 mb-4">
                Popular Destinations
              </h2>
              <p className="text-xl text-gray-600">
                Explore our hand-picked destinations across Zimbabwe
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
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
                    <p className="text-gray-200 mb-4">
                      {destination.description}
                    </p>
                    <Link href={destination.href}>
                      <a className="inline-flex items-center text-white font-medium">
                        Explore
                        <svg
                          className="w-5 h-5 ml-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17 8l4 4m0 0l-4 4m4-4H3"
                          />
                        </svg>
                      </a>
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}

const destinations = [
  {
    id: 1,
    name: 'Victoria Falls',
    description: "Experience one of the world's largest waterfalls",
    image: '/images/tours/victoria-falls.jpg',
    href: '/attractions/victoria-falls-zimbabwe',
  },
  {
    id: 2,
    name: 'Hwange National Park',
    description: 'Home to over 100 species of mammals',
    image: '/images/tours/Hwange.jpg',
    href: '/attractions/hwange',
  },
  {
    id: 3,
    name: 'Great Zimbabwe',
    description: 'Ancient ruins of a remarkable civilization',
    image: '/images/tours/Great-Zimbabwe.jpg',
    href: '/attractions/great-zimbabwe',
  },
];
