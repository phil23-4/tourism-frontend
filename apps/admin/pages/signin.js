import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Brand from '@visit-zimbabwe/ui/Brand';
import { adminLogin } from '../lib/admin-auth';
import { redirectSignedInAdmin } from '../lib/admin-page';

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || 'https://visit-zimbabwe.com';

export async function getServerSideProps(context) {
  return redirectSignedInAdmin(context);
}

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await adminLogin(email, password);
      await router.replace('/');
    } catch (err) {
      setError(err?.message || 'Sign-in failed. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <>
      <Head>
        <title>Sign in | Visit Zimbabwe Admin</title>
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
            <h1 className="text-2xl">Sign in</h1>
            <p className="mt-2 text-sm leading-[22px] text-ink-soft">
              Use your Visit Zimbabwe administrator account.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
              {error && (
                <p className="admin-error" role="alert">
                  {error}
                </p>
              )}

              <div>
                <label htmlFor="email" className="admin-label">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="admin-field mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="password" className="admin-label">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="admin-field mt-1.5"
                />
              </div>

              <button
                type="submit"
                className="admin-btn admin-btn-primary w-full"
                disabled={submitting}
              >
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-xs text-ink-muted">
            Traveller?{' '}
            <a
              href={WEB_URL}
              className="font-medium text-ink underline underline-offset-4"
            >
              Visit the public site
            </a>
            .
          </p>
        </div>
      </main>
    </>
  );
}
