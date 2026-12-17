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

export default function VerifyEmail() {
  const router = useRouter();
  const token = firstQuery(router.query.token);
  const attempted = useRef(false);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!router.isReady || !token || attempted.current) return;

    attempted.current = true;
    setStatus('verifying');

    clientRequest('/api/auth/verify-email', {
      method: 'POST',
      body: { token },
    })
      .then(() => setStatus('success'))
      .catch((error) => {
        setStatus('error');
        setMessage(error.message);
      });
  }, [router.isReady, token]);

  return (
    <>
      <Head>
        <title>Verify Email | Visit Zimbabwe</title>
        <meta name="description" content="Verify the email address on your Visit Zimbabwe account." />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>

      <AuthShell title="Verify your email">
        {!router.isReady || status === 'verifying' ? (
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-ink-muted"
          >
            <Spinner />
            Verifying your email address…
          </p>
        ) : null}

        {router.isReady && status === 'success' ? (
          <>
            <p role="status" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">
              Your email address is verified. You can now sign in to your account.
            </p>
            <Link href="/login" className="btn-dark mt-7 w-full">
              Sign in
            </Link>
          </>
        ) : null}

        {router.isReady && status === 'error' && (
          <>
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {message ||
                'This verification link is invalid or has expired.'}
            </p>
            <p className="mt-4 text-sm leading-6 text-ink-soft">
              Sign in and request a new verification email from your profile
              settings.
            </p>
            <Link href="/profile" className="btn-dark mt-7 w-full">
              Go to your profile
            </Link>
          </>
        )}

        {router.isReady && !token && status === 'idle' && (
          <>
            <p role="alert" className="text-sm leading-6 text-ink-soft">
              This verification link is missing its token. Open the link from
              your email again, or sign in and request a new one.
            </p>
            <Link href="/profile" className="btn-dark mt-7 w-full">
              Go to your profile
            </Link>
          </>
        )}
      </AuthShell>
    </>
  );
}
