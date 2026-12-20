import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../components/AdminShell';
import UserAccountForm from '../components/people/UserAccountForm';
import UserAvatar from '../components/people/UserAvatar';
import UserRoleBadge from '../components/people/UserBadges';
import UserProfileSummary from '../components/people/UserProfileSummary';
import UserSessions from '../components/people/UserSessions';
import NotificationPreferencesForm from '../components/settings/NotificationPreferencesForm';
import PasswordResetAction from '../components/settings/PasswordResetAction';
import MfaSettings from '../components/settings/MfaSettings';
import SecurityPolicyForm from '../components/settings/SecurityPolicyForm';
import {
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../components/ui';
import { adminLogout } from '../lib/admin-auth';
import { adminRequest } from '../lib/admin-client';
import { requireAdminPage } from '../lib/admin-page';
import { hasPermission } from '../lib/permissions';
import {
  roleDescription,
  userDisplayName,
} from '../lib/users';

const WEB_URL =
  process.env.NEXT_PUBLIC_WEB_URL || 'https://visit-zimbabwe.com';

const TABS = [
  { id: 'account', label: 'Account' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'security', label: 'Security' },
  { id: 'workspace', label: 'Workspace' },
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function AccountSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-6"
    >
      <p className="sr-only">Loading account settings…</p>
      {[0, 1, 2].map((index) => (
        <div key={index} className="admin-panel p-5 sm:p-6">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export default function SettingsPage({ admin }) {
  const router = useRouter();
  const canReadSecurity = hasPermission(admin, 'security.read');
  const canManageSecurity = hasPermission(admin, 'security.manage');
  const [currentAdmin, setCurrentAdmin] = useState(admin);
  const [activeTab, setActiveTab] = useState('account');
  const [account, setAccount] = useState(null);
  const [accountStatus, setAccountStatus] = useState('loading');
  const [accountError, setAccountError] = useState('');
  const [accountReloadKey, setAccountReloadKey] = useState(0);
  const [sessions, setSessions] = useState([]);
  const [sessionsStatus, setSessionsStatus] = useState('loading');
  const [sessionsError, setSessionsError] = useState('');
  const [sessionsReloadKey, setSessionsReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setAccountStatus('loading');
      setAccountError('');

      try {
        const payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(admin.id)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.user) {
          throw new Error('The API returned an unexpected account response.');
        }

        setAccount(payload.user);
        setCurrentAdmin((current) => ({
          ...current,
          username: payload.user.username,
          email: payload.user.email,
        }));
        setAccountStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setAccountError(
          requestError?.message ||
            'We could not load your account details. Please try again.'
        );
        setAccountStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [accountReloadKey, admin.id, router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setSessionsStatus('loading');
      setSessionsError('');

      try {
        const payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(admin.id)}/sessions`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.sessions)) {
          throw new Error(
            'The API returned an unexpected session response.'
          );
        }

        setSessions(payload.sessions);
        setSessionsStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setSessionsError(
          requestError?.message ||
            'We could not load your active sessions. Please try again.'
        );
        setSessionsStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [admin.id, router, sessionsReloadKey]);

  const selectTab = (tabId) => {
    setActiveTab(tabId);
    setNotice('');
  };

  const handleAccountUpdated = (updated) => {
    setAccount((current) => ({
      ...current,
      ...updated,
      profile: updated?.profile || current?.profile || null,
    }));
    setCurrentAdmin((current) => ({
      ...current,
      username: updated?.username ?? current.username,
      email: updated?.email ?? current.email,
    }));
    setNotice('Account details saved.');
  };

  const handleSessionsChanged = (message) => {
    setNotice(message);
    setSessionsReloadKey((key) => key + 1);
  };

  const handlePasswordResetSent = async () => {
    await adminLogout();
    await router.replace({
      pathname: '/signin',
      query: { notice: 'password-reset' },
    });
  };

  return (
    <AdminShell
      admin={currentAdmin}
      title="Settings"
      description="Account, notification, security and workspace settings."
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div
        role="tablist"
        aria-label="Settings sections"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {TABS.map((tab) => {
          const selected = tab.id === activeTab;

          return (
            <button
              key={tab.id}
              id={`settings-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => selectTab(tab.id)}
              className={`relative inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-[13px] font-medium transition-colors after:absolute after:-inset-1 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 ${
                selected
                  ? 'border-ink bg-ink text-white'
                  : 'border-line-control bg-paper text-ink-soft hover:border-ink hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        id={`settings-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`settings-tab-${activeTab}`}
        className="mt-6 max-w-4xl space-y-6"
      >
        {activeTab === 'account' ? (
          accountStatus === 'loading' ? (
            <AccountSkeleton />
          ) : accountStatus === 'error' || !account ? (
            <ErrorState
              title="We could not load your account details."
              description={accountError}
              onRetry={() => setAccountReloadKey((key) => key + 1)}
            />
          ) : (
            <>
              <section className="admin-panel p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <UserAvatar user={account} size="lg" />
                    <div className="min-w-0">
                      <p className="admin-eyebrow">Signed in</p>
                      <h2 className="mt-1 break-words text-xl">
                        {userDisplayName(account)}
                      </h2>
                      <p className="mt-1 break-all text-sm leading-[22px] text-ink-soft">
                        {account.email}
                      </p>
                    </div>
                  </div>
                  <UserRoleBadge role={account.role} />
                </div>
                <p className="mt-4 text-sm leading-[22px] text-ink-soft">
                  {roleDescription(account.role)}
                </p>
                <Link
                  href={`/people/${encodeURIComponent(account.id)}`}
                  className="mt-4 inline-block text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open account in People
                </Link>
              </section>

              <section className="admin-panel p-5 sm:p-6">
                <h2 className="text-lg font-semibold">Account details</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Update the username or email used to sign in to the admin
                  workspace.
                </p>
                <div className="mt-5">
                  <UserAccountForm
                    user={account}
                    onUpdated={handleAccountUpdated}
                  />
                </div>
              </section>

              <section className="admin-panel p-5 sm:p-6">
                <h2 className="text-lg font-semibold">Profile</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Profile details associated with this administrator account.
                </p>
                <div className="mt-5">
                  <UserProfileSummary user={account} />
                </div>
              </section>
            </>
          )
        ) : null}

        {activeTab === 'notifications' ? (
          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">
              Notification preferences
            </h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Choose which booking, reminder, review and messaging
              notifications are sent to this administrator account.
            </p>
            <div className="mt-5">
              <NotificationPreferencesForm />
            </div>
          </section>
        ) : null}

        {activeTab === 'security' ? (
          <>
            <MfaSettings />

            <section className="admin-panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Password</h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                Send a single-use password reset link to your account email.
                All active sessions are revoked immediately, including this
                one, so you will be signed out.
              </p>
              <div className="mt-5">
                <PasswordResetAction
                  user={account}
                  onSent={handlePasswordResetSent}
                />
              </div>
            </section>

            <section className="admin-panel p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Active sessions</h2>
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    Devices currently signed in to this administrator account.
                    Revoking all sessions signs you out everywhere, including
                    here.
                  </p>
                </div>
              </div>
              <div className="mt-5">
                {sessionsStatus === 'loading' ? (
                  <div role="status" aria-live="polite">
                    <p className="sr-only">Loading active sessions…</p>
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="mt-4 h-16 w-full" />
                  </div>
                ) : sessionsStatus === 'error' ? (
                  <ErrorState
                    title="We could not load your active sessions."
                    description={sessionsError}
                    onRetry={() =>
                      setSessionsReloadKey((key) => key + 1)
                    }
                  />
                ) : (
                  <UserSessions
                    userId={account?.id || admin.id}
                    sessions={sessions}
                    onChanged={handleSessionsChanged}
                  />
                )}
              </div>
            </section>

            <section className="admin-panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Administrator access</h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                Create and edit custom roles from Roles &amp; permissions.
                Role changes and account deletion must be performed by another
                administrator from the People module.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                <Link
                  href="/roles"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open roles &amp; permissions
                </Link>
                <Link
                  href="/people"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open People
                </Link>
              </div>
            </section>

            {canReadSecurity ? (
              <SecurityPolicyForm canManage={canManageSecurity} />
            ) : (
              <section className="admin-panel p-5 sm:p-6">
                <h2 className="text-lg font-semibold">Security policy</h2>
                <InlineMessage tone="info" className="mt-4">
                  Your role can manage your own sign-in security here, but it
                  cannot view the workspace-wide security policy.
                </InlineMessage>
              </section>
            )}
          </>
        ) : null}

        {activeTab === 'workspace' ? (
          <>
            <section className="admin-panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Team access</h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                Built-in and custom roles are managed from Roles &amp;
                permissions. Password resets and active sessions for the
                whole team are managed in People.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                <Link
                  href="/roles"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open roles &amp; permissions
                </Link>
                <Link
                  href="/people"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open People
                </Link>
              </div>
            </section>

            <section className="admin-panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Audit and reporting</h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                Overview counters are live API totals. Reporting now exposes
                configurable periods, report definitions and saved report
                defaults through the reporting API.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                <Link
                  href="/reports"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open reports
                </Link>
                <Link
                  href="/reports#saved-views"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Saved report views
                </Link>
                <Link
                  href="/recovery/audit"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open audit log
                </Link>
                <Link
                  href="/recovery/restore-requests"
                  className="text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open restore requests
                </Link>
              </div>
            </section>

            <section className="admin-panel p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Public website</h2>
              <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                The traveller-facing site runs on a separate origin with its own
                session and security headers.
              </p>
              <a
                href={WEB_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block text-sm font-medium text-ink underline underline-offset-4"
              >
                View website
              </a>
            </section>
          </>
        ) : null}
      </div>
    </AdminShell>
  );
}
