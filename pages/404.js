import Link from 'next/link';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';

export default function NotFound() {
  return (
    <Layout>
      <Seo
        title="Page not found"
        description="The page you were looking for does not exist. Browse Zimbabwe attractions and tours instead."
        noindex
      />

      <section className="mx-auto max-w-2xl px-4 py-32 text-center sm:px-6">
        <p className="text-7xl font-bold text-yellow-500">404</p>
        <h1 className="mt-4 text-3xl font-bold text-white">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-4 text-gray-300">
          The link may be out of date, or the page may have moved. Try one of
          these instead:
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="rounded-md bg-yellow-500 px-5 py-3 font-medium text-black hover:bg-yellow-400"
          >
            Back to homepage
          </Link>
          <Link
            href="/attractions"
            className="rounded-md border border-gray-600 px-5 py-3 font-medium text-gray-100 hover:border-gray-400"
          >
            Browse attractions
          </Link>
          <Link
            href="/tours"
            className="rounded-md border border-gray-600 px-5 py-3 font-medium text-gray-100 hover:border-gray-400"
          >
            Browse tours
          </Link>
        </div>
      </section>
    </Layout>
  );
}
