import { motion } from 'framer-motion';
import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import { ArrowRightIcon, CalendarIcon, XIcon } from '@heroicons/react/outline';
import HeroCarousel from '../components/home/HeroCarousel';
import ExperienceSection from '../components/home/ExperienceSection';
import SocialIcons from '../components/common/SocialIcons';
import HeroHeader from '../components/home/HeroHeader';
import PopularDestinations from '../components/home/PopularDestinations';

export default function Home() {
  return (
    <Layout isTransparent={true}>
      <Head>
        <title>Visit Zimbabwe | Your Ultimate Travel Companion</title>
      </Head>

      <main>
        {/* Hero Section */}
        <section className="relative h-screen flex items-center">
          <HeroCarousel />

          {/* Add social media icons */}
          <SocialIcons />

          {/* Hero header */}
          <HeroHeader />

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
        <section className="bg-gray-900 py-16">
          <div className="text-center mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="text-yellow-500 font-medium mb-4 block">
                EXPLORE ZIMBABWE
              </span>
              <h2 className="text-4xl font-bold text-white mb-4">Tourism</h2>
              <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                Immerse yourself in the warmth and beauty of Zimbabwe! Discover
                majestic Victoria Falls, stunning national parks, and vibrant
                culture. From adventure seekers to nature lovers,
                Zimbabwe&apos;s got it all. Come for the scenery, stay for the
                hospitality.
              </p>
            </motion.div>
          </div>
          {/* Propular Destinations */}
          <PopularDestinations />
          {/* Featured Experiences */}
          <ExperienceSection />
        </section>
      </main>
    </Layout>
  );
}
