import Head from 'next/head';
import Link from 'next/link';

// Deliberately self-contained: if the app tree failed, the error page must
// still render.
export default function ServerError() {
  return (
    <>
      <Head>
        <title>Something went wrong | Visit Zimbabwe</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="flex min-h-screen items-center justify-center bg-paper px-6 py-24">
        <div className="max-w-md text-center">
          <p className="eyebrow justify-center">
            Error
          </p>
          <h1 className="mt-5 text-4xl font-semibold tracking-[-0.04em] text-ink">
            Something went wrong
          </h1>
          <p className="mt-4 text-ink-soft">
            The error has been reported. Reload the page, or head back to the
            homepage to keep exploring Zimbabwe.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-dark"
            >
              Reload page
            </button>
            <Link
              href="/"
              className="btn-outline"
            >
              Go to homepage
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
