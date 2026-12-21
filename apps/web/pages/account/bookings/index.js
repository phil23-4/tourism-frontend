import Link from 'next/link';
import Layout from '../../../components/common/Layout/layout';
import Seo from '../../../components/common/Seo';
import AccountNav from '../../../components/account/AccountNav';
import ProfileSection from '../../../components/account/ProfileSection';
import BookingHistory from '../../../components/account/BookingHistory';
import { isMfaEnrollmentRequired, readSession } from '../../../lib/session';

export async function getServerSideProps({ req }) {
  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: '/login?next=%2Faccount%2Fbookings',
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent(
          '/account/bookings'
        )}`,
        permanent: false,
      },
    };
  }

  return { props: {} };
}

export default function AccountBookings() {
  return (
    <Layout>
      <Seo
        title="Your bookings"
        description="Review and manage the tour bookings on your Visit Zimbabwe account."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Your bookings</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                See the places you have reserved, your departure details and
                what happens next. You can pay online from each booking’s
                details.
              </p>
              <Link
                href="/profile"
                className="mt-6 inline-flex text-sm font-medium text-ink underline-offset-4 hover:underline"
              >
                ← Back to profile settings
              </Link>
            </div>
          </div>
        </header>

        <AccountNav />

        <div className="wrap max-w-4xl py-10 lg:py-14">
          <ProfileSection
            id="bookings"
            eyebrow="Travel plans"
            title="Reservations and booking history"
            description="Pending bookings hold your places only for a limited time while our team confirms them. You can cancel a pending or confirmed booking from here."
          >
            <BookingHistory />
          </ProfileSection>
        </div>
      </div>
    </Layout>
  );
}
