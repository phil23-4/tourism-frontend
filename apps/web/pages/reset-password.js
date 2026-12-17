import { useState } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { useRouter } from 'next/router';
import AuthShell from '../components/auth/AuthShell';
import { clientRequest } from '../lib/client-request';
import { validateNewPassword } from '../lib/password';
import Spinner from '../components/common/Spinner';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function ResetPassword() {
  const router = useRouter();
  const token = firstQuery(router.query.token);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (status === 'saving') return;

    setError('');

    const passwordCheck = validateNewPassword(password);

    if (!passwordCheck.valid) {
      setError(passwordCheck.message + '.');
      return;
    }

    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setStatus('saving');

    try {
      await clientRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { token, password },
      });
      setStatus('success');
    } catch (requestError) {
      setError(requestError.message);
      setStatus('idle');
    }
  };

  if (!router.isReady) {
    return (
      <>
        <Head>
          <title>Reset Password | Visit Zimbabwe</title>
          <meta
            name="description"
            content="Reset the password for your Visit Zimbabwe account."
          />
          <meta name="robots" content="noindex, nofollow" />
        </Head>
        <AuthShell title="Reset your password">
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-ink-muted"
          >
            <Spinner />
            Checking your reset link…
          </p>
        </AuthShell>
      </>
    );
  }

  if (status === 'success') {
    return (
      <>
        <Head>
          <title>Password Updated | Visit Zimbabwe</title>
          <meta
            name="description"
            content="Your Visit Zimbabwe password has been updated."
          />
          <meta name="robots" content="noindex, nofollow" />
        </Head>
        <AuthShell title="Password updated">
          <p role="status" className="text-sm leading-6 text-ink-soft">
            Your password has been changed and existing sessions have been
            signed out. Sign in with your new password.
          </p>
          <Link href="/login" className="btn-dark mt-7 w-full">
            Sign in
          </Link>
        </AuthShell>
      </>
    );
  }

  if (!token) {
    return (
      <>
        <Head>
          <title>Invalid Reset Link | Visit Zimbabwe</title>
          <meta
            name="description"
            content="Request a new password reset link for your Visit Zimbabwe account."
          />
          <meta name="robots" content="noindex, nofollow" />
        </Head>
        <AuthShell title="Reset link missing">
          <p role="alert" className="text-sm leading-6 text-ink-soft">
            This reset link is incomplete or has expired. Request a new one and
            use the link from the email.
          </p>
          <Link href="/forgot-password" className="btn-dark mt-7 w-full">
            Request a new reset link
          </Link>
        </AuthShell>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Reset Password | Visit Zimbabwe</title>
        <meta name="description" content="Choose a new password for your Visit Zimbabwe account." />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>

      <AuthShell title="Choose a new password">
        {error ? (
          <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="password-new" className="label">
              New password
            </label>
            <input
              id="password-new"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field"
              required
              aria-describedby="password-rule"
            />
          </div>

          <div>
            <label htmlFor="password-confirm" className="label">
              Confirm new password
            </label>
            <input
              id="password-confirm"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="field"
              required
            />
          </div>

          <p id="password-rule" className="text-xs leading-5 text-ink-muted">
            Use at least 8 characters, including one letter and one number.
          </p>

          <button
            type="submit"
            className="btn-dark w-full"
            disabled={status === 'saving'}
            aria-busy={status === 'saving'}
          >
            {status === 'saving' ? 'Updating password…' : 'Update password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-muted">
          <Link href="/login" className="underline underline-offset-4 hover:text-ink">
            Back to sign in
          </Link>
          {' · '}
          <Link href="/forgot-password" className="underline underline-offset-4 hover:text-ink">
            Request a new link
          </Link>
        </p>
      </AuthShell>
    </>
  );
}
