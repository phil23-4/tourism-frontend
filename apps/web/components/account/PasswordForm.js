import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { accountRequest } from '../../lib/account-client';
import { AUTH_EVENT } from '../../lib/auth';
import FormMessage from './FormMessage';

const EMPTY_VALUES = {
  currentPassword: '',
  password: '',
  confirmPassword: '',
};

export default function PasswordForm() {
  const router = useRouter();
  const redirectTimer = useRef(null);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(
    () => () => {
      window.clearTimeout(redirectTimer.current);
    },
    []
  );

  const updateValue = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError('');
    setSuccess('');

    if (values.password !== values.confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    if (values.password === values.currentPassword) {
      setError('Choose a password that is different from your current one.');
      return;
    }

    setSaving(true);

    try {
      const payload = await accountRequest('/api/account/password', {
        method: 'PATCH',
        body: {
          currentPassword: values.currentPassword,
          password: values.password,
        },
      });

      setValues(EMPTY_VALUES);
      setSuccess(
        payload?.message || 'Password updated. Sign in again with your new password.'
      );
      window.dispatchEvent(new Event(AUTH_EVENT));

      redirectTimer.current = window.setTimeout(() => {
        router.replace('/login?password=changed&next=%2Fprofile');
      }, 1100);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid gap-5">
        <div>
          <label htmlFor="password-current" className="label">
            Current password
          </label>
          <input
            id="password-current"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
            className="field"
            value={values.currentPassword}
            onChange={(event) => updateValue('currentPassword', event.target.value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="password-new" className="label">
              New password
            </label>
            <input
              id="password-new"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              aria-describedby="password-requirements"
              className="field"
              value={values.password}
              onChange={(event) => updateValue('password', event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="password-confirm" className="label">
              Confirm new password
            </label>
            <input
              id="password-confirm"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="field"
              value={values.confirmPassword}
              onChange={(event) => updateValue('confirmPassword', event.target.value)}
            />
          </div>
        </div>
      </div>

      <p id="password-requirements" className="mt-3 text-xs leading-5 text-ink-muted">
        Use at least 8 characters, including one letter and one number. Changing
        your password signs you out on every device.
      </p>

      <div className="mt-6">
        <button type="submit" className="btn-dark" disabled={saving} aria-busy={saving}>
          {saving ? 'Updating…' : 'Update password'}
        </button>
      </div>

      <FormMessage error={error} success={success} />
    </form>
  );
}
