import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import AuthShell from '../components/auth/AuthShell';
import { clientRequest } from '../lib/client-request';
import { logout } from '../lib/auth';
import { mfaChallengeExpiry } from '../lib/mfa';
import {
  isSessionExpiredError,
  sessionNoticeFromError,
  signInPath,
} from '../lib/session-notice';
import {
  appendSessionCookies,
  readSession,
  toPublicUser,
} from '../lib/session';
import { createServerSession } from '../lib/server-session';

function safeNextPath(value) {
  if (typeof value !== 'string') return '/profile';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/profile';
  }
  return value;
}

export async function getServerSideProps(context) {
  const nextPath = safeNextPath(context.query.next);
  const initial = readSession(context.req);

  if (
    !initial.user ||
    (!initial.accessToken && !initial.refreshToken)
  ) {
    return {
      redirect: {
        destination: `/login?next=${encodeURIComponent(
          context.resolvedUrl || '/mfa-setup'
        )}`,
        permanent: false,
      },
    };
  }

  const session = createServerSession(context.req, context.res);

  try {
    const result = await session.request('/v1/auth/mfa/status');

    if (!result.ok) {
      return {
        redirect: {
          destination: signInPath(
            context.resolvedUrl || '/mfa-setup',
            sessionNoticeFromError({ status: 401, errorCode: result.errorCode })
          ),
          permanent: false,
        },
      };
    }

    if (result.data?.mfa?.enabled) {
      if (initial.user.mfaEnrollmentRequired) {
        const clean = { ...initial.user };
        delete clean.mfaEnrollmentRequired;
        appendSessionCookies(context.res, { user: toPublicUser(clean) });
      }

      return { redirect: { destination: nextPath, permanent: false } };
    }
  } catch (error) {
    if (error?.status === 401) {
      return {
        redirect: {
          destination: signInPath(
            context.resolvedUrl || '/mfa-setup',
            sessionNoticeFromError(error)
          ),
          permanent: false,
        },
      };
    }
    // A network/5xx outage still lets the page render so the user can retry.
  }

  return { props: { nextPath } };
}

export default function MfaSetupPage({ nextPath }) {
  const router = useRouter();
  const [step, setStep] = useState('password');
  const [password, setPassword] = useState('');
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleError = (requestError, fallback) => {
    if (isSessionExpiredError(requestError)) {
      router.replace(
        signInPath(router.asPath, sessionNoticeFromError(requestError))
      );
      return;
    }

    setError(requestError?.message || fallback);
  };

  const handleSetup = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (!password) {
      setError('Enter your current password.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = await clientRequest('/api/session/mfa/setup', {
        method: 'POST',
        body: { password },
      });
      setSetup(payload);
      setPassword('');
      setCode('');
      setStep('setup');
    } catch (requestError) {
      handleError(
        requestError,
        'We could not start MFA setup. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (event) => {
    event.preventDefault();

    if (submitting) return;

    if (!code.trim()) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = await clientRequest('/api/session/mfa/confirm', {
        method: 'POST',
        body: { code: code.trim() },
      });
      setRecoveryCodes(
        Array.isArray(payload?.recoveryCodes) ? payload.recoveryCodes : []
      );
      setStep('codes');
    } catch (requestError) {
      handleError(
        requestError,
        'We could not confirm that code. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    await router.replace('/login');
  };

  const expires = setup?.expiresAt
    ? mfaChallengeExpiry(setup.expiresAt)
    : '';

  return (
    <>
      <Head>
        <title>Set up two-factor authentication | Visit Zimbabwe</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <AuthShell
        title={
          step === 'codes'
            ? 'Save your recovery codes'
            : 'Set up two-factor authentication'
        }
        subtitle={
          step === 'codes'
            ? 'These codes can each be used once if you lose access to your authenticator app.'
            : 'Two-factor authentication is required before you can continue using your account.'
        }
      >
        {error ? (
          <p
            role="alert"
            className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}

        {step === 'password' ? (
          <form onSubmit={handleSetup} className="space-y-5">
            <div>
              <label htmlFor="mfa-setup-password" className="label">
                Current password
              </label>
              <input
                id="mfa-setup-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field"
                required
              />
              <p className="mt-2 text-xs leading-5 text-ink-muted">
                Confirm your password to begin MFA setup.
              </p>
            </div>

            <button
              type="submit"
              className="btn-dark w-full"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? 'Starting setup…' : 'Continue'}
            </button>
          </form>
        ) : null}

        {step === 'setup' && setup ? (
          <form onSubmit={handleConfirm} className="space-y-5">
            <div className="rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4">
              <p className="text-sm font-medium text-ink">
                1. Add this account to your authenticator app
              </p>
              <p className="mt-1 text-sm leading-6 text-ink-muted">
                Enter the setup key manually, or open the setup link.
              </p>
              <code className="mt-3 block break-all rounded-xl bg-white p-3 text-sm text-ink">
                {setup.secret}
              </code>
              {setup.otpauthUrl ? (
                <a
                  href={setup.otpauthUrl}
                  className="mt-3 inline-block text-sm font-medium text-ink underline underline-offset-4"
                >
                  Open in authenticator app
                </a>
              ) : null}
              {expires ? (
                <p className="mt-2 text-xs leading-5 text-ink-muted">
                  This setup key expires at {expires}. If it expires, start
                  again.
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="mfa-setup-code" className="label">
                2. Enter the code from your app
              </label>
              <input
                id="mfa-setup-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="field"
                required
              />
            </div>

            <button
              type="submit"
              className="btn-dark w-full"
              disabled={submitting}
              aria-busy={submitting}
            >
              {submitting ? 'Confirming…' : 'Confirm and enable MFA'}
            </button>
          </form>
        ) : null}

        {step === 'codes' ? (
          <div className="space-y-5">
            <ul className="grid grid-cols-2 gap-2 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4 font-mono text-sm text-ink">
              {recoveryCodes.map((recoveryCode) => (
                <li key={recoveryCode}>{recoveryCode}</li>
              ))}
            </ul>
            <button
              type="button"
              className="btn-dark w-full"
              onClick={() => router.replace(nextPath)}
            >
              Continue
            </button>
          </div>
        ) : null}

        {step !== 'codes' ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-5 w-full text-center text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            Sign out
          </button>
        ) : null}
      </AuthShell>
    </>
  );
}
