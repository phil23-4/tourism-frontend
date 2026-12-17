import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { validateUserUpdate } from '../../lib/users';

export default function UserAccountForm({ user, onUpdated }) {
  const router = useRouter();
  const [username, setUsername] = useState(user.username || '');
  const [email, setEmail] = useState(user.email || '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateUserUpdate({ username, email });

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(validation.errors.form || '');
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    try {
      const payload = await adminRequest(
        `/api/admin/users/${encodeURIComponent(user.id)}`,
        { method: 'PATCH', body: validation.value }
      );

      if (!payload?.user) {
        throw new Error('The API returned an unexpected user response.');
      }

      setUsername(payload.user.username || '');
      setEmail(payload.user.email || '');
      onUpdated?.(payload.user);
    } catch (error) {
      if (error?.status === 401) {
        await router.replace('/signin');
        return;
      }

      if (error?.errorCode === 'EMAIL_TAKEN') {
        setErrors({ email: 'That email address is already in use.' });
      } else if (error?.errors && typeof error.errors === 'object') {
        setErrors(error.errors);
      } else {
        setFormError(
          error?.message ||
            'We could not save those account details. Please try again.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {formError ? <InlineMessage tone="error">{formError}</InlineMessage> : null}

      <FormField
        id={`person-username-${user.id}`}
        label="Username"
        error={errors.username}
        hint="3–30 characters."
      >
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="username"
            type="text"
            autoComplete="off"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className="admin-field"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </FormField>

      <FormField
        id={`person-email-${user.id}`}
        label="Email"
        error={errors.email}
        hint="Changing the email address clears its verification status."
      >
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            name="email"
            type="email"
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="admin-field"
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </FormField>

      <Button type="submit" loading={saving}>
        Save changes
      </Button>
    </form>
  );
}
