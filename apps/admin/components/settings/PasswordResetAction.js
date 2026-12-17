import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, ConfirmDialog } from '../ui';
import { adminRequest } from '../../lib/admin-client';

export default function PasswordResetAction({ user, onSent }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openDialog = () => {
    setError('');
    setOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setOpen(false);
    setError('');
  };

  const send = async () => {
    if (saving || !user?.id) return;

    setSaving(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/users/${encodeURIComponent(user.id)}/reset-password`,
        { method: 'POST' }
      );

      setSaving(false);
      setOpen(false);
      onSent?.(payload?.message || 'Password reset email sent.');
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not send the password reset email. Please try again.'
      );
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        disabled={!user?.id}
        onClick={openDialog}
      >
        Send password reset email
      </Button>

      <ConfirmDialog
        open={open}
        onClose={closeDialog}
        title="Send a password reset email?"
        description={`A single-use reset link will be emailed to ${
          user?.email || 'your account email'
        }. All active sessions will be revoked immediately, including this one, so you will be signed out.`}
        confirmLabel="Send reset email"
        pendingLabel="Sending email…"
        tone="default"
        pending={saving}
        error={error}
        onConfirm={send}
      />
    </>
  );
}
