import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Brand from '@visit-zimbabwe/ui/Brand';
import { Button, FormField, InlineMessage } from '../components/ui';
import { adminRequest } from '../lib/admin-client';
import { adminLogout } from '../lib/admin-auth';
import {
  appendAdminSessionCookies,
  readAdminSession,
  toAdminUser,
} from '../lib/admin-session';
import { createAdminServerSession } from '../lib/admin-server-session';
import { mfaChallengeExpiry } from '../lib/mfa';

export async function getServerSideProps(context) {
  const initial = readAdminSession(context.req);
  const admin = toAdminUser(initial.user);

  if (!admin || !(initial.accessToken || initial.refreshToken)) {
    return { redirect: { destination: '/signin', permanent: false } };
  }

  const session = createAdminServerSession(context.req, context.res);

  try {
    const result = await session.request('/v1/auth/mfa/status');

    if (!result.ok) {
      return { redirect: { destination: '/signin', permanent: false } };
    }

    if (result.data?.mfa?.enabled) {
      if (admin.mfaEnrollmentRequired) {
        const clean = { ...admin };
        delete clean.mfaEnrollmentRequired;
        appendAdminSessionCookies(context.res, { user: clean });
      }

      return { redirect: { destination: '/', permanent: false } };
    }
  } catch (error) {
    // A network/5xx outage should still let the operator retry setup from the
    // page; an authentication failure goes back to sign-in.
    if (error?.status === 401) {
      return { redirect: { destination: '/signin', permanent: false } };
    }
  }

  return { props: { admin } };
}

export default function MfaSetupPage({ admin }) {
  const router = useRouter();
  const [step, setStep] = useState('password');
  const [password, setPassword] = useState('');
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleError = (requestError, fallback) => {
    if (
      requestError?.status === 401 &&
      requestError?.errorCode !== 'INVALID_PASSWORD'
    ) {
      router.replace('/signin');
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
      const payload = await adminRequest('/api/session/mfa/setup', {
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
      const payload = await adminRequest('/api/session/mfa/confirm', {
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
    await adminLogout();
    await router.replace('/signin');
  };

  const expires = setup?.expiresAt
    ? mfaChallengeExpiry(setup.expiresAt)
    : '';

  return (
    <>
      <Head>
        <title>Set up two-factor authentication | Visit Zimbabwe Admin</title>
      </Head>
      <main className="flex min-h-screen items-center justify-center bg-paper-warm px-5 py-12">
        <div className="w-full max-w-[448px]">
          <div className="flex items-center justify-center">
            <Brand />
            <span className="ml-2.5 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Admin
            </span>
          </div>

          <div className="admin-panel mt-8 p-6 sm:p-8">
            <h1 className="text-2xl">
              {step === 'codes'
                ? 'Save your recovery codes'
                : 'Set up two-factor authentication'}
            </h1>
            <p className="mt-2 text-sm leading-[22px] text-ink-soft">
              {step === 'codes'
                ? 'These codes can each be used once if you lose access to your authenticator app.'
                : 'Your administrator policy requires MFA before you can use the admin workspace.'}
            </p>

            {error ? (
              <InlineMessage tone="error" className="mt-4">
                {error}
              </InlineMessage>
            ) : null}

            {step === 'password' ? (
              <form onSubmit={handleSetup} className="mt-6 space-y-5" noValidate>
                <FormField
                  id="mfa-setup-password"
                  label="Current password"
                  hint={`Confirm the password for ${admin.email || 'your admin account'}.`}
                  required
                >
                  {({ id, describedBy, invalid, required }) => (
                    <input
                      id={id}
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required={required}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="admin-field"
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                    />
                  )}
                </FormField>

                <Button type="submit" className="w-full" loading={submitting}>
                  {submitting ? 'Starting setup…' : 'Continue'}
                </Button>
              </form>
            ) : null}

            {step === 'setup' && setup ? (
              <form onSubmit={handleConfirm} className="mt-6 space-y-5" noValidate>
                <div>
                  <p className="text-sm font-medium text-ink">
                    1. Add this account to your authenticator app
                  </p>
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    Enter the setup key manually, or open the setup link.
                  </p>
                  <code className="mt-3 block break-all rounded-xl bg-surface-muted p-3 text-sm text-ink">
                    {setup.secret}
                  </code>
                  {setup.otpauthUrl ? (
                    <a
                      href={setup.otpauthUrl}
                      className="mt-3 inline-block text-[13px] font-medium text-ink underline underline-offset-4"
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

                <FormField
                  id="mfa-setup-code"
                  label="2. Enter the code from your app"
                  hint="6-digit authenticator code."
                  required
                >
                  {({ id, describedBy, invalid, required }) => (
                    <input
                      id={id}
                      name="code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required={required}
                      value={code}
                      onChange={(event) => setCode(event.target.value)}
                      className="admin-field"
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                    />
                  )}
                </FormField>

                <Button type="submit" className="w-full" loading={submitting}>
                  {submitting ? 'Confirming…' : 'Confirm and enable MFA'}
                </Button>
              </form>
            ) : null}

            {step === 'codes' ? (
              <div className="mt-6 space-y-5">
                <ul className="grid grid-cols-2 gap-2 rounded-xl bg-surface-muted p-3 font-mono text-sm text-ink">
                  {recoveryCodes.map((recoveryCode) => (
                    <li key={recoveryCode}>{recoveryCode}</li>
                  ))}
                </ul>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => router.replace('/')}
                >
                  Continue to admin
                </Button>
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
          </div>
        </div>
      </main>
    </>
  );
}
