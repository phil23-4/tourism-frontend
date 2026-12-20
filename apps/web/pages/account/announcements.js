import Link from 'next/link';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import AccountNav from '../../components/account/AccountNav';
import ProfileSection from '../../components/account/ProfileSection';
import AnnouncementInbox from '../../components/account/AnnouncementInbox';
import { isMfaEnrollmentRequired, readSession } from '../../lib/session';

const NEXT_PATH = '/account/announcements';

export async function getServerSideProps({ req }) {
  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: `/login?next=${encodeURIComponent(NEXT_PATH)}`,
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent(NEXT_PATH)}`,
        permanent: false,
      },
    };
  }

  return { props: {} };
}

export default function AccountAnnouncements() {
  return (
    <Layout>
      <Seo
        title="Announcements"
        description="Read the announcement inbox for your Visit Zimbabwe account."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Announcements</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                Messages sent to your account from the Visit Zimbabwe team.
                Only announcements delivered to you appear here.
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
            id="announcements"
            eyebrow="Inbox"
            title="Your announcement inbox"
            description="Open the messages sent to your account and mark them as read. The count in the account navigation follows your unread announcements."
          >
            <AnnouncementInbox />
          </ProfileSection>
        </div>
      </div>
    </Layout>
  );
}
