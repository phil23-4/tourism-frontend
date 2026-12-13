import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import AuthShell from '../components/auth/AuthShell';
import { apiRequest } from '../lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'loading') return;
    setStatus('loading');
    setMessage('');

    try {
      // 204 on success, even when the account does not exist.
      await apiRequest('/v1/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
      setStatus('success');
      setMessage('Please check your email for the reset link.');
    } catch (error) {
      setStatus('error');
      setMessage('Something went wrong. Please try again.');
    }
  };

  return (
    <>
      <Head>
        <title>Forgot Password | Visit Zimbabwe</title>
        <meta name="description" content="Reset the password for your Visit Zimbabwe account." />
        <meta name="robots" content="noindex, nofollow" />
        <link rel="icon" href="/favicon.png" />
      </Head>

      <AuthShell
        title="Forgot your password?"
        subtitle={
          <>
            Remembered it?{' '}
            <Link href="/login" className="font-medium text-ink underline underline-offset-4">
              Sign in
            </Link>
          </>
        }
      >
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
              aria-describedby="email-status"
            />
          </div>

          <button type="submit" className="btn-dark w-full" disabled={status === 'loading'}>
            {status === 'loading' ? 'Sending…' : 'Send reset link'}
          </button>
        </form>

        <p
          id="email-status"
          role="status"
          aria-live="polite"
          className={`mt-5 text-center text-sm ${
            status === 'error' ? 'text-red-600' : 'text-accent'
          }`}
        >
          {message}
        </p>
      </AuthShell>
    </>
  );
}
