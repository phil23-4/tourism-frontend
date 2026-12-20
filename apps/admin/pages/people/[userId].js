import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../components/AdminShell';
import RecordAuditTimeline from '../../components/audit/RecordAuditTimeline';
import UserAvatar from '../../components/people/UserAvatar';
import UserRoleBadge, {
  EmailVerificationBadge,
} from '../../components/people/UserBadges';
import UserAccountForm from '../../components/people/UserAccountForm';
import UserActions from '../../components/people/UserActions';
import UserProfileSummary from '../../components/people/UserProfileSummary';
import UserSessions from '../../components/people/UserSessions';
import {
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  DEFAULT_ROLES,
  normalizeRoles,
  roleDescription,
  userDisplayName,
} from '../../lib/users';

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      userId: String(context.params.userId),
    },
  };
}

export default function PersonDetailPage({ admin, userId }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [userStatus, setUserStatus] = useState('loading');
  const [userError, setUserError] = useState('');
  const [sessions, setSessions] = useState([]);
  const [sessionsStatus, setSessionsStatus] = useState('loading');
  const [sessionsError, setSessionsError] = useState('');
  const [notice, setNotice] = useState('');
  const [userReloadKey, setUserReloadKey] = useState(0);
  const [sessionsReloadKey, setSessionsReloadKey] = useState(0);
  const [roles, setRoles] = useState(DEFAULT_ROLES);

  useEffect(() => {
    let active = true;

    adminRequest('/api/admin/roles')
      .then((payload) => {
        if (active && Array.isArray(payload?.roles)) {
          setRoles(normalizeRoles(payload.roles));
        }
      })
      .catch(() => {
        // Keep the built-in fallback labels; account management still works.
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (router.query.notice !== 'created') return;

    setNotice('The person has been created.');
    router.replace(`/people/${encodeURIComponent(userId)}`, undefined, {
      shallow: true,
    });
  }, [router, router.query.notice, userId]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setUserStatus('loading');
      setUserError('');

      try {
        const payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(userId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.user) {
          throw new Error('The API returned an unexpected user response.');
        }

        setUser(payload.user);
        setUserStatus('ready');
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setUserError(
          error?.message ||
            'We could not load that person. Please try again.'
        );
        setUserStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router, userReloadKey, userId]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setSessionsStatus('loading');
      setSessionsError('');

      try {
        const payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(userId)}/sessions`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.sessions)) {
          throw new Error('The API returned an unexpected session response.');
        }

        setSessions(payload.sessions);
        setSessionsStatus('ready');
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setSessionsError(
          error?.message ||
            'We could not load that person’s sessions. Please try again.'
        );
        setSessionsStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router, sessionsReloadKey, userId]);

  if (userStatus === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Person details"
        description="Account, role and session management for this person."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading person…</p>
          <div className="admin-panel p-6 sm:p-8">
            <div className="flex items-center gap-4">
              <Skeleton className="h-12 w-12" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-6 w-56 max-w-full" />
              </div>
            </div>
            <div className="mt-7 grid gap-5 sm:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <div key={index}>
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="mt-3 h-4 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (userStatus === 'error' || !user) {
    return (
      <AdminShell
        admin={admin}
        title="Person details"
        description="Account, role and session management for this person."
      >
        <ErrorState
          title="We could not load that person."
          description={
            userError ||
            'The account may have been removed. Return to the people list to try again.'
          }
          onRetry={() => setUserReloadKey((key) => key + 1)}
        >
          <Link
            href="/people"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to people
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const isSelf = Boolean(admin?.id && user.id && admin.id === user.id);

  const mergeUser = (updated) => {
    setUser((current) => ({
      ...current,
      ...updated,
      profile: updated?.profile || current?.profile || null,
    }));
  };

  const handleAccountUpdated = (updated) => {
    mergeUser(updated);
    setNotice('Account details saved.');
  };

  const handleRoleUpdated = (updated) => {
    mergeUser(updated);
  };

  const handleSessionsChanged = () => {
    setSessionsReloadKey((key) => key + 1);
  };

  const handleDeleted = () => {
    router.push('/people?notice=deleted');
  };

  return (
    <AdminShell
      admin={admin}
      title="Person details"
      description="Account, role and session management for this person."
    >
      <Link
        href="/people"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to people
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 xl:order-1">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <UserAvatar user={user} size="lg" />
                <div className="min-w-0">
                  <p className="admin-eyebrow">Person</p>
                  <h2 className="mt-1 text-xl sm:text-2xl">
                    {userDisplayName(user)}
                  </h2>
                  <p className="mt-1 break-all text-sm leading-[22px] text-ink-soft">
                    @{user.username || 'unknown'} · {user.email || '—'}
                  </p>
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    {roleDescription(user.role, roles)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <UserRoleBadge role={user.role} roles={roles} />
                <EmailVerificationBadge
                  verified={Boolean(user.isEmailVerified)}
                />
              </div>
            </div>
            {isSelf ? (
              <p className="mt-4 text-[13px] leading-[18px] text-ink-muted">
                This is your account.
              </p>
            ) : null}
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Account details</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Update the sign-in identity for this person.
            </p>
            <div className="mt-5 max-w-[720px]">
              <UserAccountForm
                key={user.id}
                user={user}
                onUpdated={handleAccountUpdated}
              />
            </div>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Profile</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Personal and contact details on the traveller profile.
            </p>
            <div className="mt-5">
              <UserProfileSummary user={user} />
            </div>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Active sessions</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Revoking a session signs the person out of that device
              immediately.
            </p>
            <div className="mt-4">
              {sessionsStatus === 'loading' ? (
                <div role="status" aria-live="polite" className="space-y-3">
                  <p className="sr-only">Loading sessions…</p>
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : sessionsStatus === 'error' ? (
                <ErrorState
                  title="We could not load sessions."
                  description={sessionsError}
                  onRetry={() =>
                    setSessionsReloadKey((key) => key + 1)
                  }
                />
              ) : (
                <UserSessions
                  userId={user.id}
                  sessions={sessions}
                  onChanged={(message) => {
                    setNotice(message);
                    handleSessionsChanged();
                  }}
                />
              )}
            </div>
          </section>
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Person actions</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Role changes, password resets and deletion are recorded in the
              audit trail.
            </p>
            <div className="mt-4">
              <UserActions
                user={user}
                roles={roles}
                isSelf={isSelf}
                onUpdated={handleRoleUpdated}
                onSessionsChanged={handleSessionsChanged}
                onNotice={setNotice}
                onDeleted={handleDeleted}
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline resourceType="user" resourceId={user.id} />
      </div>
    </AdminShell>
  );
}
