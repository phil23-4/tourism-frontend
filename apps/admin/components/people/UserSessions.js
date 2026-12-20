import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, ConfirmDialog } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { formatUserDateTime } from '../../lib/users';

const ACTION_COPY = {
  one: {
    title: 'Revoke this session?',
    description:
      'The person will need to sign in again on this device. Their other sessions are unaffected.',
    confirmLabel: 'Revoke session',
    pendingLabel: 'Revoking session…',
  },
  all: {
    title: 'Revoke all sessions?',
    description:
      'Every active session for this person will be signed out. They will need to sign in again.',
    confirmLabel: 'Revoke all sessions',
    pendingLabel: 'Revoking sessions…',
  },
};

export default function UserSessions({ userId, sessions, onChanged }) {
  const router = useRouter();
  const [pending, setPending] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const copy = pending ? ACTION_COPY[pending.type] : null;
  const canManage = useAdminCan(['manageUsers']);

  const open = (next) => {
    setPending(next);
    setError('');
  };

  const close = () => {
    if (saving) return;
    setPending(null);
    setError('');
  };

  const execute = async () => {
    if (!pending || saving) return;

    setSaving(true);
    setError('');

    try {
      let payload;

      if (pending.type === 'one') {
        payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(userId)}/sessions/${encodeURIComponent(
            pending.session.id
          )}`,
          { method: 'DELETE' }
        );
      } else {
        payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(userId)}/sessions`,
          { method: 'DELETE' }
        );
      }

      const revoked =
        pending.type === 'one'
          ? 1
          : Math.max(0, Number(payload?.revoked) || 0);
      const message =
        revoked > 0
          ? `${revoked} session${revoked === 1 ? '' : 's'} revoked.`
          : 'No active sessions were revoked.';

      setSaving(false);
      setPending(null);
      onChanged?.(message);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not revoke that session. Please try again.'
      );
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          <span className="tabular-nums">{sessions.length}</span> active{' '}
          {sessions.length === 1 ? 'session' : 'sessions'}
        </p>
        {canManage && sessions.length > 0 ? (
          <Button
            variant="danger-subtle"
            size="sm"
            onClick={() => open({ type: 'all' })}
          >
            Revoke all sessions
          </Button>
        ) : null}
      </div>

      {sessions.length === 0 ? (
        <p className="mt-4 text-sm leading-[22px] text-ink-muted">
          No active sessions.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line-soft">
          {sessions.map((session) => (
            <li
              key={session.id}
              className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
            >
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-medium text-ink"
                  title={session.userAgent || ''}
                >
                  {session.userAgent || 'Unknown device'}
                </p>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  {session.ipAddress || 'IP address unavailable'}
                </p>
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-[18px] text-ink-muted">
                  <div>
                    <dt className="inline">Created </dt>
                    <dd className="inline">
                      {formatUserDateTime(session.createdAt) || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">Last used </dt>
                    <dd className="inline">
                      {formatUserDateTime(session.lastUsedAt) || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline">Expires </dt>
                    <dd className="inline">
                      {formatUserDateTime(session.expiresAt) || '—'}
                    </dd>
                  </div>
                </dl>
              </div>
              {canManage ? (
                <Button
                  variant="danger-subtle"
                  size="sm"
                  onClick={() => open({ type: 'one', session })}
                >
                  Revoke
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        onClose={close}
        title={copy?.title || 'Revoke session'}
        description={copy?.description}
        confirmLabel={copy?.confirmLabel || 'Revoke session'}
        pendingLabel={copy?.pendingLabel}
        tone="danger"
        pending={saving}
        error={error}
        onConfirm={execute}
      />
    </>
  );
}
