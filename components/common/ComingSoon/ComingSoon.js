import Head from 'next/head';
import Link from 'next/link';
import Layout from '../Layout/layout';

// Used by routes that are intentionally not built yet. They are de-indexed and
// not linked from the navigation, so visitors cannot land on a dead end.
export default function ComingSoon({ title, description }) {
  // React 19 hoists metadata; a <title> with multiple children renders empty,
  // so the full string is built before it reaches the element.
  const pageTitle = `${title} | Visit Zimbabwe`;

  return (
    <Layout>
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={description} />
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <section className="mx-auto max-w-3xl px-4 py-32 text-center sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-yellow-500">
          Coming soon
        </p>
        <h1 className="mt-4 text-4xl font-bold text-white">{title}</h1>
        <p className="mt-4 text-lg text-gray-300">{description}</p>
        <p className="mt-2 text-sm text-gray-500">
          This page is not published yet. Explore what is available today:
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/attractions"
            className="rounded-md bg-yellow-500 px-5 py-3 font-medium text-black hover:bg-yellow-400"
          >
            Browse attractions
          </Link>
          <Link
            href="/tours"
            className="rounded-md bg-yellow-500 px-5 py-3 font-medium text-black hover:bg-yellow-400"
          >
            Browse tours
          </Link>
          <Link
            href="/contact"
            className="rounded-md border border-gray-600 px-5 py-3 font-medium text-gray-100 hover:border-gray-400"
          >
            Contact us
          </Link>
        </div>
      </section>
    </Layout>
  );
}
