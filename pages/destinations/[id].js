import Head from 'next/head';
import Layout from '../../components/common/Layout/layout';

export async function getStaticPaths() {
  // Call an external API endpoint to get destinations
  const res = await fetch('http://localhost:3000/v1/destinations');
  const destinations = await res.json();

  // Get the paths we want to pre-render based on destinations
  const paths = destinations.results.map((destination) => ({
    params: { id: destination.id },
  }));
  // Set fallback to blocking. Now any new destination added destination build will SSR
  // to ensure SEO. It will then be static for all subsequent requests
  return { paths, fallback: 'blocking' };
}

export async function getStaticProps({ params }) {
  const res = await fetch(`http://localhost:3000/v1/destinations/${params.id}`);
  const data = await res.json();

  return {
    props: {
      destination: data,
    },
  };
}

function Destination({ destination }) {
  return (
    <Layout>
      <Head>
        <title>{destination.name} | Destination</title>
        <link rel="icon" href="/favicon.png" />
      </Head>
      <div>
        <h1>{destination.name}</h1>
        <p>{destination.summary}</p>
      </div>
    </Layout>
  );
}

export default Destination;
