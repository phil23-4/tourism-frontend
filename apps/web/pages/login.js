import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import AuthShell from '../components/auth/AuthShell';
import { login, verifyMfa } from '../lib/auth';
import { mfaChallengeExpiry } from '../lib/mfa';
import { sessionNoticeCopy } from '../lib/session-notice';

function safeNextPath(value) {
  if (typeof value !== 'string') return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/';
  }
  return value;
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const nextPath = safeNextPath(router.query.next);
  const passwordChanged = router.query.password === 'changed';
  const deactivated = router.query.deactivated === '1';
  const sessionNotice = sessionNoticeCopy(router.query.session);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);

      if (result?.mfaRequired) {
        setChallenge({
          mfaToken: result.mfaToken,
          expiresAt: result.expiresAt || null,
        });
        setCode('');
        setPassword('');
        return;
      }

      if (result?.mfaEnrollmentRequired) {
        await router.push(
          `/mfa-setup?next=${encodeURIComponent(nextPath)}`
        );
        return;
      }

      router.push(nextPath);
    } catch (error) {
      if (error.name === 'TypeError' || error.status === 0) {
        setError('Server is unavailable. Please try again later.');
      } else {
        setError(error.message || 'Failed to log in');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();

    if (!challenge || loading) return;

    if (!code.trim()) {
      setError('Enter the code from your authenticator app or a recovery code.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await verifyMfa(challenge.mfaToken, code.trim());
      await router.push(nextPath);
    } catch (verifyError) {
      if (verifyError?.name === 'TypeError' || verifyError?.status === 0) {
        setError('Server is unavailable. Please try again later.');
      } else {
        setError(verifyError.message || 'Verification failed. Please try again.');
      }

      if (
        verifyError?.errorCode === 'MFA_CHALLENGE_INVALID' ||
        verifyError?.errorCode === 'MFA_CHALLENGE_EXHAUSTED'
      ) {
        setChallenge(null);
        setCode('');
      }
    } finally {
      setLoading(false);
    }
  };

  const startOver = () => {
    setChallenge(null);
    setCode('');
    setError('');
  };

  return (
    <>
      <Head>
        <title>Login | Visit Zimbabwe</title>
        <meta
          name="description"
          content="Sign in to your Visit Zimbabwe account to manage your profile and enquiries."
        />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>

      <AuthShell
        title={challenge ? 'Two-factor verification' : 'Welcome back'}
        subtitle={
          challenge ? (
            'Enter the 6-digit code from your authenticator app or a recovery code.'
          ) : (
            <>
              New here?{' '}
              <Link href="/signup" className="font-medium text-ink underline underline-offset-4">
                Create an account
              </Link>
            </>
          )
        }
      >
        {passwordChanged && !error && (
          <p
            role="status"
            className="mb-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
          >
            Your password has been updated. Sign in with your new password.
          </p>
        )}

        {sessionNotice && !error && (
          <p
            role="status"
            className="mb-5 rounded-xl bg-[#fdf3e7] px-4 py-3 text-sm text-[#8a4b12]"
          >
            {sessionNotice}
          </p>
        )}

        {deactivated && !error && (
          <p
            role="status"
            className="mb-5 rounded-xl bg-[#fdf3e7] px-4 py-3 text-sm text-[#8a4b12]"
          >
            Your account has been deactivated. You can no longer sign in with
            this account.
          </p>
        )}

        {error && (
          <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <form
          onSubmit={challenge ? handleVerify : handleSubmit}
          className="space-y-5"
        >
          {challenge ? (
            <>
              <div>
                <label htmlFor="mfa-code" className="label">
                  Authentication code
                </label>
                <input
                  type="text"
                  id="mfa-code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="field"
                  required
                  autoFocus
                />
                <p className="mt-2 text-xs leading-5 text-ink-muted">
                  6-digit authenticator code or a recovery code.
                </p>
              </div>

              {challenge.expiresAt ? (
                <p className="text-xs leading-5 text-ink-muted">
                  This verification session expires at{' '}
                  {mfaChallengeExpiry(challenge.expiresAt)}. If it expires,
                  sign in again to get a new challenge.
                </p>
              ) : null}
            </>
          ) : (
            <>
              <div>
                <label htmlFor="email" className="label">
                  Email address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="label">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="mb-2 text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field"
                  required
                />
              </div>
            </>
          )}

          <button type="submit" className="btn-dark w-full" disabled={loading} aria-busy={loading}>
            {loading
              ? challenge
                ? 'Verifying…'
                : 'Signing in…'
              : challenge
                ? 'Verify code'
                : 'Sign in'}
          </button>

          {challenge ? (
            <button
              type="button"
              onClick={startOver}
              className="w-full text-center text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Use a different account
            </button>
          ) : null}
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-ink-muted">
          By signing in you agree to our{' '}
          <Link href="/terms" className="underline underline-offset-2">
            terms
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
      </AuthShell>
    </>
  );
}
