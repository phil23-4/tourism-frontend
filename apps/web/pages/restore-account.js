import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { useRouter } from 'next/router';
import AuthShell from '../components/auth/AuthShell';
import { clientRequest } from '../lib/client-request';
import Spinner from '../components/common/Spinner';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

function RequestForm() {
  const router = useRouter();
  const wasDeleted = router.query.deleted === '1';
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (status === 'sending') return;

    setStatus('sending');
    setError('');
    setMessage('');

    try {
      const payload = await clientRequest('/api/auth/restore-account', {
        method: 'POST',
        body: { email },
      });
      setStatus('sent');
      setMessage(payload?.message || '');
    } catch (requestError) {
      setStatus('idle');
      setError(requestError.message);
    }
  };

  return (
    <AuthShell
      title="Restore your account"
      subtitle={
        <>
          Remembered your details?{' '}
          <Link href="/login" className="font-medium text-ink underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      {wasDeleted ? (
        <p role="status" className="mb-5 rounded-xl bg-[#fdf3e7] px-4 py-3 text-sm text-[#8a4b12]">
          Your account has been deleted. Enter your email address below to
          request restoration. An administrator must approve it.
        </p>
      ) : null}

      {status === 'sent' ? (
        <>
          <p role="status" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">
            {message ||
              'If that address belongs to a deleted account, a restoration link is on its way.'}
          </p>
          <p className="mt-4 text-sm leading-6 text-ink-soft">
            Open the link in that email to send a restoration request. An
            administrator reviews every request.
          </p>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <div>
            <label htmlFor="restore-email" className="label">
              Email address
            </label>
            <input
              id="restore-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="field"
              required
            />
          </div>

          <button
            type="submit"
            className="btn-dark w-full"
            disabled={status === 'sending'}
            aria-busy={status === 'sending'}
          >
            {status === 'sending' ? 'Sending…' : 'Send restoration link'}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-xs leading-5 text-ink-muted">
        Deleted accounts can only be restored by an administrator after the
        emailed link is confirmed.
      </p>
    </AuthShell>
  );
}

function ConfirmRestore({ token }) {
  const attempted = useRef(false);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token || attempted.current) return;

    attempted.current = true;
    setStatus('confirming');

    clientRequest('/api/auth/restore-account/confirm', {
      method: 'POST',
      body: { token },
    })
      .then((payload) => {
        setStatus('success');
        setMessage(
          payload?.message ||
            'Your restoration request has been sent for administrator approval.'
        );
      })
      .catch((error) => {
        setStatus('error');
        setMessage(error.message);
      });
  }, [token]);

  return (
    <AuthShell title="Confirm account restoration">
      {status === 'confirming' || status === 'idle' ? (
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 text-sm text-ink-muted"
        >
          <Spinner />
          Confirming your restoration request…
        </p>
      ) : null}

      {status === 'success' ? (
        <>
          <p role="status" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">
            {message}
          </p>
          <p className="mt-4 text-sm leading-6 text-ink-soft">
            We will email you when an administrator has reviewed the request.
            Until then, you cannot sign in to the deleted account.
          </p>
          <Link href="/login" className="btn-dark mt-7 w-full">
            Back to sign in
          </Link>
        </>
      ) : null}

      {status === 'error' ? (
        <>
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {message}
          </p>
          <Link href="/restore-account" className="btn-dark mt-7 w-full">
            Request a new restoration link
          </Link>
        </>
      ) : null}
    </AuthShell>
  );
}

export default function RestoreAccount() {
  const router = useRouter();
  const token = firstQuery(router.query.token);

  if (!router.isReady) {
    return (
      <>
        <Head>
          <title>Restore Account | Visit Zimbabwe</title>
          <meta
            name="description"
            content="Request restoration of a deleted Visit Zimbabwe account."
          />
          <meta name="robots" content="noindex, nofollow" />
        </Head>
        <AuthShell title="Restore your account">
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-ink-muted"
          >
            <Spinner />
            Loading…
          </p>
        </AuthShell>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Restore Account | Visit Zimbabwe</title>
        <meta
          name="description"
          content="Request restoration of a deleted Visit Zimbabwe account."
        />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>
      {token ? <ConfirmRestore token={token} /> : <RequestForm />}
    </>
  );
}
