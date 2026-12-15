import Link from 'next/link';
import Layout from '../../../components/common/Layout/layout';
import Seo from '../../../components/common/Seo';
import ProfileSection from '../../../components/account/ProfileSection';
import AdminBookingQueue from '../../../components/bookings/AdminBookingQueue';
import { readSession } from '../../../lib/session';

export async function getServerSideProps({ req }) {
  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: '/login?next=%2Fadmin%2Fbookings',
        permanent: false,
      },
    };
  }

  if (user.role !== 'admin') {
    return {
      redirect: {
        destination: '/profile',
        permanent: false,
      },
    };
  }

  return { props: {} };
}

export default function AdminBookingsPage() {
  return (
    <Layout>
      <Seo
        title="Booking management"
        description="Review and manage tour bookings for Visit Zimbabwe."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Administration</p>
              <h1 className="display-sm mt-4">Booking management</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                Confirm pending holds, complete bookings after the activity, and
                record no-shows. Full payment management arrives in a later
                phase.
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

        <div className="wrap max-w-5xl py-10 lg:py-14">
          <ProfileSection
            id="booking-queue"
            eyebrow="Operations"
            title="All bookings"
            description="Use the status filters to find bookings that need action. Pending bookings hold places only until their hold expires."
          >
            <AdminBookingQueue />
          </ProfileSection>
        </div>
      </div>
    </Layout>
  );
}
