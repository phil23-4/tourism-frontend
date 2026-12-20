import Link from 'next/link';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import AccountNav from '../../components/account/AccountNav';
import ProfileSection from '../../components/account/ProfileSection';
import NotificationPreferencesForm from '../../components/account/NotificationPreferencesForm';
import { isMfaEnrollmentRequired, readSession } from '../../lib/session';

export async function getServerSideProps({ req }) {
  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: '/login?next=%2Faccount%2Fnotifications',
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent(
          '/account/notifications'
        )}`,
        permanent: false,
      },
    };
  }

  return { props: {} };
}

export default function NotificationPreferences() {
  return (
    <Layout>
      <Seo
        title="Notification preferences"
        description="Choose which booking, reminder, review and messaging notifications you receive."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Notification preferences</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                Choose what we contact you about and whether we may use SMS or
                WhatsApp when you have added a mobile number.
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

        <div className="wrap max-w-3xl py-10 lg:py-14">
          <ProfileSection
            id="notifications"
            eyebrow="Contact"
            title="What we send you"
            description="These settings apply to your account email and any mobile number saved on your profile. You can change them at any time."
          >
            <NotificationPreferencesForm />
          </ProfileSection>
        </div>
      </div>
    </Layout>
  );
}
