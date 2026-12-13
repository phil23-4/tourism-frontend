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

      <section className="mx-auto max-w-3xl px-5 pb-32 pt-40 text-center sm:px-8">
        <p className="eyebrow">
          Coming soon
        </p>
        <h1 className="mt-5 text-5xl font-semibold tracking-[-0.04em] text-ink">{title}</h1>
        <p className="mt-4 text-lg text-ink-soft">{description}</p>
        <p className="mt-2 text-sm text-ink-muted">
          This page is not published yet. Explore what is available today:
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/attractions"
            className="btn-dark"
          >
            Browse attractions
          </Link>
          <Link
            href="/tours"
            className="btn-dark"
          >
            Browse tours
          </Link>
          <Link
            href="/contact"
            className="btn-outline"
          >
            Contact us
          </Link>
        </div>
      </section>
    </Layout>
  );
}
