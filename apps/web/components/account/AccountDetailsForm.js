import { useEffect, useState } from 'react';
import { accountRequest } from '../../lib/account-client';
import { AUTH_EVENT } from '../../lib/auth';
import FormMessage from './FormMessage';

export default function AccountDetailsForm({ user, onUpdated }) {
  const [values, setValues] = useState({
    username: user?.username || '',
    email: user?.email || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setValues({
      username: user?.username || '',
      email: user?.email || '',
    });
  }, [user?.id, user?.username, user?.email]);

  const updateValue = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = await accountRequest('/api/account', {
        method: 'PATCH',
        body: values,
      });

      if (payload?.user) {
        onUpdated?.(payload.user);
        window.dispatchEvent(new Event(AUTH_EVENT));
      }

      setSuccess('Your sign-in details have been saved.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="account-username" className="label">
            Username
          </label>
          <input
            id="account-username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={3}
            maxLength={30}
            className="field"
            value={values.username}
            onChange={(event) => updateValue('username', event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="account-email" className="label">
            Sign-in email
          </label>
          <input
            id="account-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            className="field"
            value={values.email}
            onChange={(event) => updateValue('email', event.target.value)}
          />
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-ink-muted">
        Use this email address and password to sign in to Visit Zimbabwe.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-dark" disabled={saving} aria-busy={saving}>
          {saving ? 'Saving…' : 'Save account details'}
        </button>
      </div>

      <FormMessage error={error} success={success} />
    </form>
  );
}
