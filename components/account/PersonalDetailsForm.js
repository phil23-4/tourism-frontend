import { useEffect, useState } from 'react';
import { accountRequest } from '../../lib/account-client';
import FormMessage from './FormMessage';

export default function PersonalDetailsForm({ profile, onUpdated }) {
  const personal = profile?.personal_info || {};
  const [values, setValues] = useState({
    firstName: personal.firstName || '',
    lastName: personal.lastName || '',
    age: personal.age ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setValues({
      firstName: personal.firstName || '',
      lastName: personal.lastName || '',
      age: personal.age ?? '',
    });
  }, [
    profile?.id,
    personal.firstName,
    personal.lastName,
    personal.age,
  ]);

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
      const payload = await accountRequest('/api/account/profile', {
        method: 'PATCH',
        body: {
          personal_info: {
            firstName: values.firstName,
            lastName: values.lastName,
            age: values.age,
          },
        },
      });

      if (payload?.profile) {
        onUpdated?.(payload.profile);
      }

      setSuccess('Your personal details have been saved.');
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
          <label htmlFor="profile-first-name" className="label">
            First name
          </label>
          <input
            id="profile-first-name"
            name="firstName"
            type="text"
            autoComplete="given-name"
            maxLength={80}
            className="field"
            value={values.firstName}
            onChange={(event) => updateValue('firstName', event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="profile-last-name" className="label">
            Last name
          </label>
          <input
            id="profile-last-name"
            name="lastName"
            type="text"
            autoComplete="family-name"
            maxLength={80}
            className="field"
            value={values.lastName}
            onChange={(event) => updateValue('lastName', event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="profile-age" className="label">
            Age
          </label>
          <input
            id="profile-age"
            name="age"
            type="number"
            inputMode="numeric"
            min="0"
            max="150"
            step="1"
            autoComplete="off"
            className="field"
            value={values.age}
            onChange={(event) => updateValue('age', event.target.value)}
          />
        </div>
      </div>

      <p className="mt-3 text-xs leading-5 text-ink-muted">
        Your name appears on reviews and enquiries you send through the site.
      </p>

      <div className="mt-6">
        <button type="submit" className="btn-dark" disabled={saving} aria-busy={saving}>
          {saving ? 'Saving…' : 'Save personal details'}
        </button>
      </div>

      <FormMessage error={error} success={success} />
    </form>
  );
}
