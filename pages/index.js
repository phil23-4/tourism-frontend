import { motion } from 'framer-motion';
import Layout from '../components/common/Layout/layout';
import HeroCarousel from '../components/home/HeroCarousel';
import ExperienceSection from '../components/home/ExperienceSection';
import SocialIcons from '../components/common/SocialIcons';
import HeroHeader from '../components/home/HeroHeader';
import PopularDestinations from '../components/home/PopularDestinations';
import Investment from '../components/home/InvestmentSection';
import Header from '../components/home/SectionHeader';
import MeetingSection from '../components/home/MeetingSection';
import NewsletterSection from '../components/home/NewsletterSection';
import PopularStays from '../components/home/AccomodationSection';
import Seo, { SITE_URL } from '../components/common/Seo';
import { loadDestinations } from '../lib/data';

const headerData = [
  {
    title: 'Tourism',
    subtitle: 'Explore Zimbabwe',
    description: `Immerse yourself in the warmth and beauty of Zimbabwe! Discover majestic Victoria Falls, stunning national parks, and vibrant culture. From adventure seekers to nature lovers, Zimbabwe's got it all. Come for the scenery, stay for the hospitality.`,
  },
  {
    title: 'Investment',
    subtitle: 'Investment Opportunities',
    description:
      'A land of opportunities with abundant resources and strategic advantages',
  },
  {
    title: '#MeetInZim',
    subtitle: 'Meet in Zimbabwe',
    description: 'Your Ideal Destination for Business Events and Conferences',
  },
];
export async function getStaticProps() {
  const destinations = await loadDestinations();

  return {
    props: { destinations },
    revalidate: 3600,
  };
}

export default function Home({ destinations = [] }) {
  return (
    <Layout isTransparent={true}>
      <Seo
        description="Discover Zimbabwe's hidden treasures - from the majestic Victoria Falls to stunning safaris, rich cultural heritage, and thrilling adventures. Plan your perfect African journey today!"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Visit Zimbabwe',
          url: SITE_URL,
          description:
            "Discover Zimbabwe's natural wonders, rich culture and unforgettable experiences.",
        }}
      />

      <main>
        {/* Hero Section */}
        <section
          id="hero-section"
          className="relative h-screen flex items-center"
        >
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
        <section id="tourism-section" className="bg-gray-900 py-16">
          <Header
            title={headerData[0].title}
            subtitle={headerData[0].subtitle}
            description={headerData[0].description}
          />
          {/* Popular Destinations */}
          <PopularDestinations destinations={destinations} />
          {/* Featured Experiences */}
          <ExperienceSection />
          {/* Where to Stay */}
          <PopularStays />
        </section>
        <section id="investment-section" className="py-16">
          <div className="mb-16">
            <Header
              title={headerData[1].title}
              subtitle={headerData[1].subtitle}
              description={headerData[1].description}
            />
            <Investment />
          </div>
        </section>
        <section id="meet-in-zim" className="py-16 bg-gray-900">
          <div className="mb-16">
            <Header
              title={headerData[2].title}
              subtitle={headerData[2].subtitle}
              description={headerData[2].description}
            />
          </div>
          <MeetingSection />
        </section>
        <NewsletterSection />
      </main>
    </Layout>
  );
}
