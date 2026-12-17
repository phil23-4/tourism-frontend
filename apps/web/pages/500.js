import Head from 'next/head';
import ErrorState from '../components/common/ErrorState';

// Deliberately self-contained: if the app tree failed, the error page must
// still render without depending on page-level layouts.
export default function ServerError() {
  return (
    <>
      <Head>
        <title>Something went wrong | Visit Zimbabwe</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#ffffff" />
      </Head>

      <ErrorState
        code="500"
        title="A wrong turn on our side."
        description="Something went wrong while loading this page. The error has been reported — reload, or keep exploring from the homepage."
        onReload={() => window.location.reload()}
      />
    </>
  );
}
