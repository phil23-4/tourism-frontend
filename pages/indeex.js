import Head from 'next/head';
import Layout from '../components/common/Layout/layout';
import Hero from '../components/common/Hero/hero';
import Features from '../components/home/Features';
import CallToAction from '../components/home/CallToAction';
import PopularDestinations from '../components/home/PopularDestinations';
import TopAttractions from '../components/home/TopAttractions';
import Testimonials from '../components/home/Testimonials';

export default function Home() {
  return (
    <Layout isTransparent={true}>
      <Head>
        <title>Visit Zimbabwe - Discover the Beauty of Africa</title>
        <meta name="description" content="Experience the wonders of Zimbabwe" />
      </Head>
      <main>
        <Hero />
        <CallToAction />
        <Features />
        <PopularDestinations />
        <TopAttractions />
        <Testimonials />
      </main>
    </Layout>
  );
}
