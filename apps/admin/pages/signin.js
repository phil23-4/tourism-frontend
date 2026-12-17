import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Brand from '@visit-zimbabwe/ui/Brand';
import { adminLogin } from '../lib/admin-auth';
import { redirectSignedInAdmin } from '../lib/admin-page';
import { Button, FormField, InlineMessage } from '../components/ui';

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
  const notice =
    router.query.notice === 'password-reset'
      ? 'Password reset email sent. All admin sessions were signed out; sign in again to continue.'
      : '';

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

            {notice ? (
              <InlineMessage tone="info" className="mt-4">
                {notice}
              </InlineMessage>
            ) : null}

            <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
              {error && (
                <InlineMessage tone="error">{error}</InlineMessage>
              )}

              <FormField id="email" label="Email" required>
                {({ id, describedBy, invalid, required }) => (
                  <input
                    id={id}
                    name="email"
                    type="email"
                    autoComplete="username"
                    required={required}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="admin-field"
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                  />
                )}
              </FormField>

              <FormField id="password" label="Password" required>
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
                {submitting ? 'Signing in…' : 'Sign in'}
              </Button>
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
