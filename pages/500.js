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

      <main className="flex min-h-screen items-center justify-center bg-dark px-6 py-24">
        <div className="max-w-md text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-yellow-500">
            Error
          </p>
          <h1 className="mt-4 text-3xl font-bold text-white">
            Something went wrong
          </h1>
          <p className="mt-4 text-gray-300">
            The error has been reported. Reload the page, or head back to the
            homepage to keep exploring Zimbabwe.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-yellow-500 px-5 py-3 font-medium text-black hover:bg-yellow-400"
            >
              Reload page
            </button>
            <Link
              href="/"
              className="rounded-md border border-gray-600 px-5 py-3 font-medium text-gray-100 hover:border-gray-400"
            >
              Go to homepage
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
