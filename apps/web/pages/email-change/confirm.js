import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import { useRouter } from 'next/router';
import AuthShell from '../../components/auth/AuthShell';
import { clientRequest } from '../../lib/client-request';
import Spinner from '../../components/common/Spinner';

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export default function EmailChangeConfirm() {
  const router = useRouter();
  const token = firstQuery(router.query.token);
  const attempted = useRef(false);
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');
  const [sessionsRevoked, setSessionsRevoked] = useState(null);

  useEffect(() => {
    if (!router.isReady || !token || attempted.current) return;

    attempted.current = true;
    setStatus('confirming');

    clientRequest('/api/auth/email-change/confirm', {
      method: 'POST',
      body: { token },
    })
      .then((payload) => {
        setSessionsRevoked(
          typeof payload?.sessionsRevoked === 'number'
            ? payload.sessionsRevoked
            : null
        );
        setStatus('success');
      })
      .catch((error) => {
        setStatus('error');
        setMessage(error.message);
      });
  }, [router.isReady, token]);

  return (
    <>
      <Head>
        <title>Confirm Email Change | Visit Zimbabwe</title>
        <meta
          name="description"
          content="Confirm the new email address for your Visit Zimbabwe account."
        />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>

      <AuthShell title="Confirm your new email">
        {!router.isReady || status === 'confirming' ? (
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-ink-muted"
          >
            <Spinner />
            Confirming your new email address…
          </p>
        ) : null}

        {router.isReady && status === 'success' ? (
          <>
            <p
              role="status"
              className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
            >
              Your email address has been changed and verified. Use the new
              address the next time you sign in.
            </p>
            {sessionsRevoked ? (
              <p className="mt-4 text-sm leading-6 text-ink-soft">
                {sessionsRevoked === 1
                  ? 'Your other signed-in session has been signed out.'
                  : `${sessionsRevoked} other signed-in sessions have been signed out.`}
              </p>
            ) : null}
            <Link href="/profile" className="btn-dark mt-7 w-full">
              Go to your profile
            </Link>
          </>
        ) : null}

        {router.isReady && status === 'error' ? (
          <>
            <p
              role="alert"
              className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {message ||
                'This email-change link is invalid or has expired.'}
            </p>
            <p className="mt-4 text-sm leading-6 text-ink-soft">
              Sign in and request a new email change from your profile
              settings.
            </p>
            <Link href="/profile" className="btn-dark mt-7 w-full">
              Go to your profile
            </Link>
          </>
        ) : null}

        {router.isReady && !token && status === 'idle' ? (
          <>
            <p role="alert" className="text-sm leading-6 text-ink-soft">
              This email-change link is missing its token. Open the link from
              your email again, or sign in and request a new change.
            </p>
            <Link href="/profile" className="btn-dark mt-7 w-full">
              Go to your profile
            </Link>
          </>
        ) : null}
      </AuthShell>
    </>
  );
}
