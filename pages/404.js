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

      <section className="mx-auto max-w-2xl px-5 pb-32 pt-44 text-center sm:px-8">
        <p className="eyebrow justify-center">404</p>
        <h1 className="mt-5 text-5xl font-semibold tracking-[-0.04em] text-ink sm:text-6xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-5 text-lg text-ink-soft">
          The link may be out of date, or the page may have moved. Try one of
          these instead:
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="btn-dark"
          >
            Back to homepage
          </Link>
          <Link
            href="/attractions"
            className="btn-outline"
          >
            Browse attractions
          </Link>
          <Link
            href="/tours"
            className="btn-outline"
          >
            Browse tours
          </Link>
        </div>
      </section>
    </Layout>
  );
}
