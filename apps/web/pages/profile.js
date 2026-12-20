import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Layout from '../components/common/Layout/layout';
import Seo from '../components/common/Seo';
import AccountNav from '../components/account/AccountNav';
import ProfileAvatar from '../components/account/ProfileAvatar';
import AccountDetailsForm from '../components/account/AccountDetailsForm';
import PersonalDetailsForm from '../components/account/PersonalDetailsForm';
import ContactDetailsForm from '../components/account/ContactDetailsForm';
import EmergencyContactsForm from '../components/account/EmergencyContactsForm';
import ProfilePhotoForm from '../components/account/ProfilePhotoForm';
import EmailVerificationPanel from '../components/account/EmailVerificationPanel';
import AccountDangerZone from '../components/account/AccountDangerZone';
import PasswordForm from '../components/account/PasswordForm';
import WishlistSummary from '../components/account/WishlistSummary';
import ProfileSection from '../components/account/ProfileSection';
import { useAuth } from '../hooks/useAuth';
import { accountRequest } from '../lib/account-client';
import { isMfaEnrollmentRequired, readSession } from '../lib/session';
import {
  sessionNoticeFromError,
  signInPath,
} from '../lib/session-notice';

const ROLE_LABELS = {
  user: 'Traveller',
  guide: 'Guide',
  leadGuide: 'Lead guide',
  admin: 'Administrator',
};

const SECTIONS = [
  { id: 'account', label: 'Sign-in details' },
  { id: 'photo', label: 'Profile photo' },
  { id: 'personal', label: 'Personal details' },
  { id: 'contact', label: 'Contact details' },
  { id: 'emergency', label: 'Emergency contacts' },
  { id: 'security', label: 'Password & security' },
  { id: 'bookings', label: 'My bookings', href: '/account/bookings' },
  {
    id: 'reviews',
    label: 'My reviews',
    href: '/account/reviews',
    roles: ['user'],
  },
  { id: 'notifications', label: 'Notifications', href: '/account/notifications' },
  { id: 'access', label: 'Account access' },
];

export async function getServerSideProps({ req }) {
  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: '/login?next=%2Fprofile',
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent('/profile')}`,
        permanent: false,
      },
    };
  }

  return { props: { initialUser: user } };
}

export default function Profile({ initialUser }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [account, setAccount] = useState(initialUser);
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      setStatus('loading');
      setLoadError('');

      try {
        const payload = await accountRequest('/api/account');

        if (!active) return;

        if (payload?.user) {
          setAccount((current) => ({ ...current, ...payload.user }));
        }
        setProfile(payload?.profile || null);
        setStatus('ready');
      } catch (error) {
        if (!active) return;

        if (error?.status === 401) {
          router.replace(
            signInPath('/profile', sessionNoticeFromError(error))
          );
          return;
        }

        setLoadError(error.message);
        setStatus('error');
      }
    }

    loadAccount();

    return () => {
      active = false;
    };
  }, [reloadKey, router]);

  const handleAccountUpdated = useCallback((updatedUser) => {
    setAccount((current) => ({ ...current, ...updatedUser }));
  }, []);

  const handleProfileUpdated = useCallback((updatedProfile) => {
    setProfile(updatedProfile);
  }, []);

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await signOut();
      await router.push('/');
    } catch {
      setSigningOut(false);
    }
  };

  const personal = profile?.personal_info || {};
  const displayName =
    [personal.firstName, personal.lastName].filter(Boolean).join(' ') ||
    account?.username ||
    'Your account';
  const photoUrl = profile?.photo?.url || account?.profile?.photo?.url || '';
  const roleLabel = ROLE_LABELS[account?.role] || 'Member';
  const visibleSections = SECTIONS.filter(
    (section) => !section.roles || section.roles.includes(account?.role)
  );

  return (
    <Layout>
      <Seo
        title="Profile settings"
        description="Manage your Visit Zimbabwe account details, password and wishlist."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Profile settings</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                Keep your personal details up to date, manage how you sign in,
                and pick up your wishlist where you left off.
              </p>
            </div>
          </div>
        </header>

        <AccountNav />

        <div className="wrap grid gap-8 py-10 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-12 lg:py-16">
          <aside className="space-y-6">
            <section className="rounded-3xl border border-[#ebe8e1] bg-white p-6">
              <div className="flex items-center gap-4">
                <ProfileAvatar name={displayName} photoUrl={photoUrl} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold tracking-[-0.02em] text-ink">
                    {displayName}
                  </p>
                  <p className="mt-0.5 truncate text-sm text-ink-muted">
                    {account?.email || '—'}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#f3f1eb] px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  {roleLabel}
                </span>
                {account?.isEmailVerified === true ? (
                  <span className="rounded-full bg-accent-soft px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-accent-dark">
                    Email verified
                  </span>
                ) : null}
                {account?.isEmailVerified === false ? (
                  <span className="rounded-full bg-[#fdf3e7] px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-[#8a4b12]">
                    Email not verified
                  </span>
                ) : null}
              </div>

              <div className="mt-6 border-t border-[#f0ede7] pt-5">
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-outline w-full"
                  disabled={signingOut}
                  aria-busy={signingOut}
                >
                  {signingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </div>
            </section>

            <nav
              aria-label="Profile sections"
              className="hidden rounded-3xl border border-[#ebe8e1] bg-white p-4 lg:block"
            >
              <p className="px-3 pt-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Account settings
              </p>
              <ul className="mt-2 space-y-0.5">
                {visibleSections.map((section) => (
                  <li key={section.id}>
                    {section.href ? (
                      <Link
                        href={section.href}
                        className="block rounded-xl px-3 py-2 text-sm text-ink-soft transition hover:bg-[#f7f6f2] hover:text-ink"
                      >
                        {section.label}
                      </Link>
                    ) : (
                      <a
                        href={`#${section.id}`}
                        className="block rounded-xl px-3 py-2 text-sm text-ink-soft transition hover:bg-[#f7f6f2] hover:text-ink"
                      >
                        {section.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            <nav
              aria-label="Account pages"
              className="rounded-3xl border border-[#ebe8e1] bg-white p-4 lg:hidden"
            >
              <p className="px-3 pt-2 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Account pages
              </p>
              <ul className="mt-2 space-y-0.5">
                {visibleSections
                  .filter((section) => section.href)
                  .map((section) => (
                    <li key={section.id}>
                      <Link
                        href={section.href}
                        className="block rounded-xl px-3 py-2 text-sm text-ink-soft transition hover:bg-[#f7f6f2] hover:text-ink"
                      >
                        {section.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </nav>

            <WishlistSummary />
          </aside>

          <div className="min-w-0">
            {status === 'loading' ? (
              <div className="space-y-6" role="status" aria-live="polite">
                <p className="sr-only">Loading your profile…</p>
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className="rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
                  >
                    <div className="h-3 w-20 animate-pulse rounded-full bg-[#eeeae2]" />
                    <div className="mt-4 h-6 w-48 animate-pulse rounded-full bg-[#eeeae2]" />
                    <div className="mt-3 h-3 w-72 max-w-full animate-pulse rounded-full bg-[#f3f1eb]" />
                    <div className="mt-8 grid gap-4 sm:grid-cols-2">
                      <div className="h-12 animate-pulse rounded-xl bg-[#f3f1eb]" />
                      <div className="h-12 animate-pulse rounded-xl bg-[#f3f1eb]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {status === 'error' ? (
              <div
                role="alert"
                className="rounded-3xl border border-[#f0d6d1] bg-[#fdf5f3] p-6 sm:p-8"
              >
                <p className="eyebrow text-[#8f2d1e]">Something went wrong</p>
                <h2 className="mt-3 text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
                  We could not load your profile.
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-6 text-ink-soft">
                  {loadError ||
                    'The account service is not responding. Please try again in a moment.'}
                </p>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="btn-dark mt-6"
                >
                  Try again
                </button>
              </div>
            ) : null}

            {status === 'ready' ? (
              <div className="space-y-6">
                <ProfileSection
                  id="account"
                  eyebrow="Account"
                  title="Sign-in details"
                  description="Update the username and email address you use to sign in."
                >
                  <AccountDetailsForm
                    user={account}
                    onUpdated={handleAccountUpdated}
                  />
                </ProfileSection>

                <ProfileSection
                  id="photo"
                  eyebrow="Profile"
                  title="Profile photo"
                  description="A photo helps guides and hosts recognise you. It appears beside your reviews."
                >
                  <ProfilePhotoForm
                    profile={profile}
                    name={displayName}
                    onUpdated={handleProfileUpdated}
                  />
                </ProfileSection>

                <ProfileSection
                  id="personal"
                  eyebrow="Profile"
                  title="Personal details"
                  description="The name shown on your account, reviews and enquiries."
                >
                  <PersonalDetailsForm
                    profile={profile}
                    onUpdated={handleProfileUpdated}
                  />
                </ProfileSection>

                <ProfileSection
                  id="contact"
                  eyebrow="Profile"
                  title="Contact details"
                  description="Optional phone numbers, email addresses and social links. These stay private."
                >
                  <ContactDetailsForm
                    profile={profile}
                    onUpdated={handleProfileUpdated}
                  />
                </ProfileSection>

                <ProfileSection
                  id="emergency"
                  eyebrow="Profile"
                  title="Emergency contacts"
                  description="Who we should contact if something happens while you are travelling. These stay private."
                >
                  <EmergencyContactsForm
                    profile={profile}
                    onUpdated={handleProfileUpdated}
                  />
                </ProfileSection>

                <ProfileSection
                  id="security"
                  eyebrow="Security"
                  title="Password & security"
                  description="Verify your email and choose a strong password. Changing your password signs you out on every device, including this one."
                >
                  <div className="space-y-6">
                    <p className="text-sm leading-6 text-ink-soft">
                      Manage two-factor authentication and see the devices
                      signed in to your account on the{' '}
                      <Link
                        href="/account/security"
                        className="font-medium text-ink underline underline-offset-4"
                      >
                        Security page
                      </Link>
                      .
                    </p>
                    <EmailVerificationPanel user={account} />
                    <PasswordForm />
                  </div>
                </ProfileSection>

                <ProfileSection
                  id="access"
                  eyebrow="Account"
                  title="Account access"
                  description="Deactivate or delete your account. Both actions sign you out immediately."
                >
                  <AccountDangerZone user={account} />
                </ProfileSection>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </Layout>
  );
}
