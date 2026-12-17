import { useState } from 'react';
import { accountRequest } from '../../lib/account-client';
import FormMessage from './FormMessage';

export default function EmailVerificationPanel({ user }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (user?.isEmailVerified === true) {
    return (
      <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">
        Your email address is verified.
      </p>
    );
  }

  const handleResend = async () => {
    if (sending) return;

    setSending(true);
    setError('');
    setSuccess('');

    try {
      const payload = await accountRequest('/api/account/verification', {
        method: 'POST',
      });
      setSuccess(
        payload?.message ||
          'If your email is not verified yet, a verification email is on its way.'
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#f0d6d1] bg-[#fdf8f6] p-5">
      <p className="text-sm font-medium text-ink">Verify your email address</p>
      <p className="mt-1.5 text-sm leading-6 text-ink-soft">
        We will send a verification link to{' '}
        <span className="font-medium text-ink">{user?.email || 'your email address'}</span>.
        Verifying helps protect your account and lets us send booking updates.
      </p>
      <button
        type="button"
        onClick={handleResend}
        className="btn-outline btn-sm mt-4"
        disabled={sending}
        aria-busy={sending}
      >
        {sending ? 'Sending…' : 'Resend verification email'}
      </button>
      <FormMessage error={error} success={success} />
    </div>
  );
}
