import { useEffect, useState } from 'react';
import { accountRequest } from '../../lib/account-client';
import { validateEmailChangeRequest } from '../../lib/account';
import FormMessage from './FormMessage';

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

export default function EmailChangePanel({ user }) {
  const [pending, setPending] = useState({
    pendingEmail: user?.pendingEmail || null,
    requestedAt: user?.pendingEmailRequestedAt || null,
    expiresAt: user?.pendingEmailExpiresAt || null,
  });
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    setPending({
      pendingEmail: user?.pendingEmail || null,
      requestedAt: user?.pendingEmailRequestedAt || null,
      expiresAt: user?.pendingEmailExpiresAt || null,
    });
  }, [
    user?.id,
    user?.pendingEmail,
    user?.pendingEmailRequestedAt,
    user?.pendingEmailExpiresAt,
  ]);

  const handleRequest = async (event) => {
    event.preventDefault();

    if (submitting) return;

    const validation = validateEmailChangeRequest({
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

    setSubmitting(true);
    setErrors({});
    setError('');
    setSuccess('');

    try {
      const payload = await accountRequest('/api/account/email-change', {
        method: 'POST',
        body: validation.value,
      });

      setPending({
        pendingEmail: payload?.pendingEmail || validation.value.newEmail,
        requestedAt: payload?.requestedAt || null,
        expiresAt: payload?.expiresAt || null,
      });
      setNewEmail('');
      setCurrentPassword('');
      setMfaCode('');
      setSuccess(
        `We sent a confirmation link to ${payload?.pendingEmail || validation.value.newEmail}. Your current email stays active until you open that link.`
      );
    } catch (requestError) {
      setError(
        requestError?.message ||
          'We could not request that email change. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (cancelling) return;

    setCancelling(true);
    setError('');
    setSuccess('');

    try {
      await accountRequest('/api/account/email-change', {
        method: 'DELETE',
      });
      setPending({ pendingEmail: null, requestedAt: null, expiresAt: null });
      setSuccess('The pending email change has been cancelled.');
    } catch (requestError) {
      setError(
        requestError?.message ||
          'We could not cancel that email change. Please try again.'
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mt-8 border-t border-[#ebe8e1] pt-7">
      <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">
        Change email address
      </h3>
      <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
        For your security, changing your sign-in email takes two steps. Confirm
        your password and any authentication code, then open the link sent to
        the new address.
      </p>

      {pending.pendingEmail ? (
        <div className="mt-4 rounded-2xl border border-[#e7dcc8] bg-[#fbf7ee] p-4">
          <p className="text-sm font-medium text-ink">
            Pending email change to{' '}
            <span className="break-all">{pending.pendingEmail}</span>
          </p>
          <p className="mt-1.5 text-sm leading-6 text-ink-soft">
            Check that address for the confirmation link. Until it is opened,
            continue signing in with{' '}
            <span className="font-medium text-ink">{user?.email}</span>.
            {pending.expiresAt
              ? ` The link expires ${formatDateTime(pending.expiresAt)}.`
              : ''}
          </p>
          <button
            type="button"
            onClick={handleCancel}
            className="btn-outline btn-sm mt-4"
            disabled={cancelling}
            aria-busy={cancelling}
          >
            {cancelling ? 'Cancelling…' : 'Cancel pending change'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleRequest} className="mt-4 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="email-change-new" className="label">
                New email address
              </label>
              <input
                id="email-change-new"
                name="newEmail"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                className="field"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                aria-invalid={Boolean(errors.newEmail) || undefined}
              />
              {errors.newEmail ? (
                <p className="mt-1.5 text-xs text-red-700">{errors.newEmail}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="email-change-password" className="label">
                Current password
              </label>
              <input
                id="email-change-password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                className="field"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                aria-invalid={Boolean(errors.currentPassword) || undefined}
              />
              {errors.currentPassword ? (
                <p className="mt-1.5 text-xs text-red-700">
                  {errors.currentPassword}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <label htmlFor="email-change-mfa" className="label">
              Authentication code{' '}
              <span className="font-normal text-ink-muted">(if enabled)</span>
            </label>
            <input
              id="email-change-mfa"
              name="mfaCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="field"
              value={mfaCode}
              onChange={(event) => setMfaCode(event.target.value)}
              aria-invalid={Boolean(errors.mfaCode) || undefined}
            />
            <p className="mt-1.5 text-xs leading-5 text-ink-muted">
              Enter a code from your authenticator app, or a recovery code. Leave
              this blank if two-factor authentication is not enabled.
            </p>
            {errors.mfaCode ? (
              <p className="mt-1.5 text-xs text-red-700">{errors.mfaCode}</p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="btn-dark"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? 'Sending confirmation…' : 'Request email change'}
            </button>
          </div>
        </form>
      )}

      <FormMessage error={error} success={success} />
    </div>
  );
}
