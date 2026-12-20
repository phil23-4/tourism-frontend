import Link from 'next/link';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import AccountNav from '../../components/account/AccountNav';
import ProfileSection from '../../components/account/ProfileSection';
import ReviewHistory from '../../components/account/ReviewHistory';
import { isMfaEnrollmentRequired, readSession } from '../../lib/session';

export async function getServerSideProps({ req }) {
  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: '/login?next=%2Faccount%2Freviews',
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent(
          '/account/reviews'
        )}`,
        permanent: false,
      },
    };
  }

  return { props: {} };
}

export default function AccountReviews() {
  return (
    <Layout>
      <Seo
        title="Your reviews"
        description="Manage the reviews you have written for Visit Zimbabwe tours and attractions."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Your reviews</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                See the reviews you have shared and update them as your travel
                plans change.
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
            id="reviews"
            eyebrow="Contributions"
            title="Reviews you've written"
            description="Only travellers who have completed a booking can leave a review. You can edit or remove your own reviews at any time."
          >
            <ReviewHistory />
          </ProfileSection>
        </div>
      </div>
    </Layout>
  );
}
