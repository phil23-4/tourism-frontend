import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  DEFAULT_ROLES,
  roleDescription,
  roleLabel,
} from '../../lib/users';

export default function UserActions({
  user,
  roles = DEFAULT_ROLES,
  isSelf = false,
  onUpdated,
  onSessionsChanged,
  onNotice,
  onDeleted,
}) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState(null);
  const [role, setRole] = useState(user.role || 'user');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const selfNoteId = `user-self-note-${user.id}`;
  const canManageUsers = useAdminCan(['manageUsers']);
  const canManageRoles = useAdminCan(['roles.manage']);

  const copy = {
    role: {
      title: 'Change this person’s role?',
      description:
        'Changing the role revokes their refresh sessions, so they will need to sign in again. The last active administrator cannot be demoted.',
      confirmLabel: 'Change role',
      pendingLabel: 'Changing role…',
      tone: 'default',
    },
    reset: {
      title: 'Send a password reset email?',
      description: `A single-use reset link will be emailed to ${
        user.email || 'the account email address'
      }. Their active sessions will be revoked immediately.`,
      confirmLabel: 'Send reset email',
      pendingLabel: 'Sending reset email…',
      tone: 'default',
    },
    delete: {
      title: 'Delete this person?',
      description:
        'This soft-deletes the account, its profile and related records. It can be restored from deleted records within the retention window.',
      confirmLabel: 'Delete person',
      pendingLabel: 'Deleting person…',
      tone: 'danger',
    },
  };
  const activeCopy = pendingAction ? copy[pendingAction] : null;

  const openAction = (action) => {
    setPendingAction(action);
    setRole(user.role || 'user');
    setReason('');
    setError('');
  };

  const closeDialog = () => {
    if (saving) return;
    setPendingAction(null);
    setReason('');
    setError('');
  };

  const execute = async () => {
    if (!pendingAction || saving) return;

    if (pendingAction === 'role' && role === user.role) {
      setPendingAction(null);
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (pendingAction === 'role') {
        const payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(user.id)}/role`,
          { method: 'PATCH', body: { role } }
        );

        if (!payload?.user) {
          throw new Error('The API returned an unexpected user response.');
        }

        setSaving(false);
        setPendingAction(null);
        onUpdated?.(payload.user);
        onSessionsChanged?.();
        onNotice?.('The role has been changed. The person will need to sign in again.');
        return;
      }

      if (pendingAction === 'reset') {
        const payload = await adminRequest(
          `/api/admin/users/${encodeURIComponent(user.id)}/reset-password`,
          { method: 'POST' }
        );

        setSaving(false);
        setPendingAction(null);
        onSessionsChanged?.();
        onNotice?.(payload?.message || 'Password reset email sent.');
        return;
      }

      const payload = await adminRequest(
        `/api/admin/users/${encodeURIComponent(user.id)}`,
        { method: 'DELETE', body: { reason: reason.trim() } }
      );

      setSaving(false);
      setPendingAction(null);
      onDeleted?.(payload);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.errorCode === 'LAST_ADMIN'
          ? 'The last active administrator cannot be demoted.'
          : requestError?.message ||
              'We could not complete that action. Please try again.'
      );
    }
  };

  return (
    <>
      {!canManageUsers && !canManageRoles ? (
        <p className="text-sm leading-[22px] text-ink-muted">
          Your role can view this person but cannot change their account.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {canManageRoles ? (
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              disabled={isSelf}
              aria-describedby={isSelf ? selfNoteId : undefined}
              onClick={() => openAction('role')}
            >
              Change role
            </Button>
          ) : null}
          {canManageUsers ? (
            <>
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                onClick={() => openAction('reset')}
              >
                Send password reset
              </Button>
              <div
                className="my-1 border-t border-line-soft"
                aria-hidden="true"
              />
              <Button
                variant="danger-subtle"
                size="md"
                className="w-full"
                disabled={isSelf}
                aria-describedby={isSelf ? selfNoteId : undefined}
                onClick={() => openAction('delete')}
              >
                Delete person
              </Button>
            </>
          ) : null}
        </div>
      )}

      {isSelf ? (
        <p
          id={selfNoteId}
          className="mt-3 text-[13px] leading-[18px] text-ink-muted"
        >
          You cannot change your own role or delete your own account from this
          screen.
        </p>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        onClose={closeDialog}
        title={activeCopy?.title || 'Update person'}
        description={activeCopy?.description}
        confirmLabel={activeCopy?.confirmLabel || 'Update person'}
        pendingLabel={activeCopy?.pendingLabel}
        tone={activeCopy?.tone || 'default'}
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        {pendingAction === 'role' ? (
          <FormField
            id={`user-role-${user.id}`}
            label="Role"
            hint={roleDescription(role, roles)}
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                aria-describedby={describedBy}
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="admin-field"
              >
                {roles.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {roleLabel(entry.key, roles)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        ) : null}

        {pendingAction === 'delete' ? (
          <FormField
            id={`user-delete-reason-${user.id}`}
            label="Deletion reason"
            optional
            hint="Stored on the deletion record."
          >
            {({ id, describedBy }) => (
              <textarea
                id={id}
                aria-describedby={describedBy}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="admin-field h-auto min-h-[112px] resize-y py-3"
                placeholder="Why is this account being deleted?"
              />
            )}
          </FormField>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
