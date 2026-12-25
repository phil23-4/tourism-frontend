import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { validateUserEmailChange } from '../../lib/users';

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function UserEmailChangeForm({ user }) {
  const router = useRouter();
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState({
    pendingEmail: user.pendingEmail || null,
    requestedAt: user.pendingEmailRequestedAt || null,
    expiresAt: user.pendingEmailExpiresAt || null,
  });

  useEffect(() => {
    setPending({
      pendingEmail: user.pendingEmail || null,
      requestedAt: user.pendingEmailRequestedAt || null,
      expiresAt: user.pendingEmailExpiresAt || null,
    });
  }, [
    user.id,
    user.pendingEmail,
    user.pendingEmailRequestedAt,
    user.pendingEmailExpiresAt,
  ]);

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateUserEmailChange({
      newEmail,
      currentPassword,
      mfaCode,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setError(Object.values(validation.errors)[0] || 'Check your details.');
      setSuccess('');
      return;
    }

    setSaving(true);
    setErrors({});
    setError('');
    setSuccess('');

    try {
      const payload = await adminRequest(
        `/api/admin/users/${encodeURIComponent(user.id)}/email-change`,
        { method: 'POST', body: validation.value }
      );

      const nextPending = {
        pendingEmail: payload?.pendingEmail || validation.value.newEmail,
        requestedAt: payload?.requestedAt || null,
        expiresAt: payload?.expiresAt || null,
      };

      setPending(nextPending);
      setNewEmail('');
      setCurrentPassword('');
      setMfaCode('');
      setSuccess(
        `A confirmation link was sent to ${nextPending.pendingEmail}. The person's current email remains active until they open it.`
      );
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      if (requestError?.errors && typeof requestError.errors === 'object') {
        setErrors(requestError.errors);
      }

      setError(
        requestError?.message ||
          'We could not request that email change. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-8 border-t border-line-soft pt-7">
      <h3 className="text-base font-semibold text-ink">Change email address</h3>
      <p className="mt-1.5 max-w-[680px] text-[13px] leading-[20px] text-ink-muted">
        Enter the person&apos;s new address. They must open the confirmation
        link sent there before the account email changes.
      </p>

      {pending.pendingEmail ? (
        <div className="mt-4 rounded-2xl border border-[#e7dcc8] bg-[#fbf7ee] p-4">
          <p className="text-sm font-medium text-ink">
            Pending change to{' '}
            <span className="break-all">{pending.pendingEmail}</span>
          </p>
          <p className="mt-1.5 text-[13px] leading-[20px] text-ink-soft">
            The current email remains{' '}
            <span className="font-medium text-ink">{user.email}</span> until
            the new address is verified.
            {pending.expiresAt
              ? ` The link expires ${formatDateTime(pending.expiresAt)}.`
              : ''}
          </p>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="mt-5 space-y-5" noValidate>
        {error ? <InlineMessage tone="error">{error}</InlineMessage> : null}

        <FormField
          id={`person-email-new-${user.id}`}
          label="New email address"
          error={errors.newEmail}
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              name="newEmail"
              type="email"
              autoComplete="off"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id={`person-email-password-${user.id}`}
            label="Your current password"
            error={errors.currentPassword}
            hint="Required to confirm this administrator request."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id={`person-email-mfa-${user.id}`}
            label="Your authentication code"
            error={errors.mfaCode}
            hint="Required if MFA is enabled on your admin account."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="mfaCode"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={mfaCode}
                onChange={(event) => setMfaCode(event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>

        <Button type="submit" loading={saving}>
          Send email-change confirmation
        </Button>
      </form>

      {success ? (
        <InlineMessage tone="success" className="mt-4">
          {success}
        </InlineMessage>
      ) : null}
    </div>
  );
}
