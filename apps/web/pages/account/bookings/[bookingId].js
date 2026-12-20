import Link from 'next/link';
import Layout from '../../../components/common/Layout/layout';
import Seo from '../../../components/common/Seo';
import AccountNav from '../../../components/account/AccountNav';
import BookingDetail from '../../../components/bookings/BookingDetail';
import { isObjectId } from '../../../lib/ids';
import { isMfaEnrollmentRequired, readSession } from '../../../lib/session';

export async function getServerSideProps({ req, params }) {
  const bookingId = params?.bookingId;

  if (!isObjectId(bookingId)) {
    return { notFound: true };
  }

  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: `/login?next=${encodeURIComponent(
          `/account/bookings/${bookingId}`
        )}`,
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent(
          `/account/bookings/${bookingId}`
        )}`,
        permanent: false,
      },
    };
  }

  return { props: { bookingId } };
}

export default function BookingDetailsPage({ bookingId }) {
  return (
    <Layout>
      <Seo
        title="Booking details"
        description="View and manage a Visit Zimbabwe tour booking."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Booking details</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                Check your departure, places and booking status, or cancel a
                reservation while it is still open.
              </p>
              <Link
                href="/account/bookings"
                className="mt-6 inline-flex text-sm font-medium text-ink underline-offset-4 hover:underline"
              >
                ← All bookings
              </Link>
            </div>
          </div>
        </header>

        <AccountNav />

        <div className="wrap max-w-4xl py-10 lg:py-14">
          <BookingDetail bookingId={bookingId} />
        </div>
      </div>
    </Layout>
  );
}
