import Head from 'next/head';
import Layout from '../components/common/Layout/layout';
import Hero from '../components/common/Hero/hero';

export default function Home() {
  return (
    <Layout isTransparent={true}>
      <Head>
        <title>Visit Zimbabwe - Discover the Beauty of Africa</title>
        <meta name="description" content="Experience the wonders of Zimbabwe" />
      </Head>
      <main>
        <Hero />
      </main>
    </Layout>
  );
}
