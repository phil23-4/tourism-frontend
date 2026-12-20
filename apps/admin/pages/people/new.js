import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../components/AdminShell';
import { Button, FormField, InlineMessage } from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import {
  DEFAULT_ROLES,
  normalizeRoles,
  roleDescription,
  roleLabel,
  validateUserCreate,
} from '../../lib/users';

const DEFAULT_FORM = {
  username: '',
  email: '',
  password: '',
  role: 'user',
};

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function NewPersonPage({ admin }) {
  const router = useRouter();
  const [form, setForm] = useState(DEFAULT_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [roles, setRoles] = useState(DEFAULT_ROLES);

  useEffect(() => {
    let active = true;

    adminRequest('/api/admin/roles')
      .then((payload) => {
        if (active && Array.isArray(payload?.roles)) {
          setRoles(normalizeRoles(payload.roles));
        }
      })
      .catch(() => {
        // Keep the built-in fallback labels; the API still validates the role.
      });

    return () => {
      active = false;
    };
  }, []);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateUserCreate(form, roles);

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError('');
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    try {
      const payload = await adminRequest('/api/admin/users', {
        method: 'POST',
        body: validation.value,
      });

      if (!payload?.user?.id) {
        throw new Error('The API returned an unexpected user response.');
      }

      await router.push(
        `/people/${encodeURIComponent(payload.user.id)}?notice=created`
      );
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
            'We could not create that person. Please try again.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      admin={admin}
      title="Add person"
      description="Create a traveller, guide, administrator or custom-role account."
    >
      <Link
        href="/people"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to people
      </Link>

      <form
        onSubmit={onSubmit}
        className="admin-panel mt-6 max-w-[720px] p-5 sm:p-6"
        noValidate
      >
        {formError ? (
          <InlineMessage tone="error" className="mb-5">
            {formError}
          </InlineMessage>
        ) : null}

        <div className="space-y-5">
          <FormField
            id="new-person-username"
            label="Username"
            error={errors.username}
            hint="3–30 characters. Usernames are unique."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="username"
                type="text"
                autoComplete="off"
                value={form.username}
                onChange={(event) =>
                  updateField('username', event.target.value)
                }
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="new-person-email"
            label="Email"
            error={errors.email}
            hint="The sign-in and notification address."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="email"
                type="email"
                autoComplete="off"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="new-person-password"
            label="Initial password"
            error={errors.password}
            hint="At least 8 characters with at least one letter and one number."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(event) =>
                  updateField('password', event.target.value)
                }
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="new-person-role"
            label="Role"
            error={errors.role}
            hint={roleDescription(form.role, roles)}
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                name="role"
                value={form.role}
                onChange={(event) => updateField('role', event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              >
                {roles.map((role) => (
                  <option key={role.key} value={role.key}>
                    {roleLabel(role.key, roles)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            variant="secondary"
            onClick={() => router.push('/people')}
          >
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Create person
          </Button>
        </div>
      </form>
    </AdminShell>
  );
}
