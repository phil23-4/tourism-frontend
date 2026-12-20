import { useCallback, useState } from 'react';
import Link from 'next/link';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import AccountNav from '../../components/account/AccountNav';
import ProfileSection from '../../components/account/ProfileSection';
import MfaSettings from '../../components/account/MfaSettings';
import SessionList from '../../components/account/SessionList';
import { isMfaEnrollmentRequired, readSession } from '../../lib/session';

const NEXT_PATH = '/account/security';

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

export default function AccountSecurity() {
  const [sessionsKey, setSessionsKey] = useState(0);
  const refreshSessions = useCallback(
    () => setSessionsKey((key) => key + 1),
    []
  );

  return (
    <Layout>
      <Seo
        title="Security"
        description="Manage two-factor authentication and the devices signed in to your Visit Zimbabwe account."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Security</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                Protect your account with two-factor authentication and review
                every device that is signed in.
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

        <div className="wrap grid max-w-4xl gap-8 py-10 lg:py-14">
          <ProfileSection
            id="two-factor"
            eyebrow="Sign-in protection"
            title="Two-factor authentication"
            description="Use an authenticator app to add a second step to your sign-in. Recovery codes help you get back in if you lose your device."
          >
            <MfaSettings onSecurityChanged={refreshSessions} />
          </ProfileSection>

          <ProfileSection
            id="sessions"
            eyebrow="Devices"
            title="Active sessions"
            description="Every browser with a valid sign-in to your account. Signing out a session ends it on that device immediately."
          >
            <SessionList refreshKey={sessionsKey} />
          </ProfileSection>
        </div>
      </div>
    </Layout>
  );
}
