import Head from 'next/head';
import Layout from '../Layout/layout';

export default function PageTemplate({ title, description, children }) {
  return (
    <Layout>
      <Head>
        <title>{title} | Visit Zimbabwe</title>
        <meta name="description" content={description} />
      </Head>
      <div className="max-w-[75rem] px-4 py-10 sm:px-6 lg:px-8 lg:py-14 mx-auto">
        {children}
      </div>
    </Layout>
  );
}
