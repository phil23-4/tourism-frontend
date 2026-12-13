import { useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Head from 'next/head';
import AuthShell from '../components/auth/AuthShell';
import { register } from '../lib/auth';

export default function Signup() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (e) => {
    e.preventDefault();

    // Mirror the API rule: at least 8 characters with one letter and one digit.
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      setError(
        'Use at least 8 characters, including one letter and one number.'
      );
      return;
    }

    setError('');
    setLoading(true);

    try {
      await register({ username, email, password });
      router.push('/');
    } catch (error) {
      if (error.name === 'TypeError' || error.status === 0) {
        setError('Server is unavailable. Please try again later.');
        return;
      }

      const message = (error.message || '').toLowerCase();

      if (message.includes('username')) {
        setError('Username is already taken.');
      } else if (message.includes('email')) {
        setError('Email is already used by someone else.');
      } else {
        setError(error.message || 'Failed to register');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Create Account | Visit Zimbabwe</title>
        <meta
          name="description"
          content="Create a Visit Zimbabwe account to save your details and send tour enquiries."
        />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>

      <AuthShell
        title="Create your account"
        subtitle={
          <>
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-ink underline underline-offset-4">
              Sign in
            </Link>
          </>
        }
      >
        {error && (
          <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSignup} className="space-y-5">
          <div>
            <label htmlFor="username" className="label">
              Username
            </label>
            <input
              type="text"
              id="username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="field"
              required
            />
          </div>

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
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
              required
              aria-describedby="password-hint"
            />
            <p id="password-hint" className="mt-2 text-xs text-ink-muted">
              At least 8 characters, with one letter and one number.
            </p>
          </div>

          <button type="submit" className="btn-dark w-full" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-ink-muted">
          By creating an account you agree to our{' '}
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
