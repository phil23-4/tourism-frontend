import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import AuthShell from '../components/auth/AuthShell';
import { login } from '../lib/auth';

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
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const nextPath = safeNextPath(router.query.next);
  const passwordChanged = router.query.password === 'changed';
  const deactivated = router.query.deactivated === '1';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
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
        title="Welcome back"
        subtitle={
          <>
            New here?{' '}
            <Link href="/signup" className="font-medium text-ink underline underline-offset-4">
              Create an account
            </Link>
          </>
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

        <form onSubmit={handleSubmit} className="space-y-5">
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

          <button type="submit" className="btn-dark w-full" disabled={loading} aria-busy={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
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
