import { useState } from 'react';
import { useRouter } from 'next/router';
import {
  Badge,
  Button,
  FormField,
  InlineMessage,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  EMPTY_ROLE_FORM,
  roleErrorMessage,
  roleToForm,
  validateRoleForm,
} from '../../lib/roles';

const RISK_TONES = {
  low: 'neutral',
  medium: 'warning',
  high: 'danger',
};

export default function RoleForm({
  mode = 'create',
  role = null,
  roles = [],
  catalogue,
  onSaved,
  onCancel,
}) {
  const router = useRouter();
  const [form, setForm] = useState(() =>
    mode === 'edit' && role ? roleToForm(role) : { ...EMPTY_ROLE_FORM, permissions: [] }
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError('');
  };

  const togglePermission = (permissionKey) => {
    setForm((current) => {
      const next = current.permissions.includes(permissionKey)
        ? current.permissions.filter((key) => key !== permissionKey)
        : [...current.permissions, permissionKey];
      return { ...current, permissions: next };
    });
    setErrors((current) => ({ ...current, permissions: undefined }));
    setFormError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const validation = validateRoleForm(form, {
      mode,
      roles,
      permissions: catalogue,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(
        Object.values(validation.errors)[0] || 'Check the role details.'
      );
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    try {
      const payload = await adminRequest(
        mode === 'create'
          ? '/api/admin/roles'
          : `/api/admin/roles/${encodeURIComponent(role.key)}`,
        {
          method: mode === 'create' ? 'POST' : 'PATCH',
          body: validation.value,
        }
      );

      onSaved?.(payload?.role, mode);
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      if (requestError?.errors && typeof requestError.errors === 'object') {
        setErrors(requestError.errors);
      }

      setFormError(
        roleErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not save that role. Please try again.'
        )
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="admin-panel p-5 sm:p-6"
      noValidate
    >
      <h2 className="text-lg font-semibold">
        {mode === 'create' ? 'Create a custom role' : `Edit ${role?.name}`}
      </h2>
      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
        Custom roles can be assigned to people from the People module.
        Changing a person’s role revokes their sessions and requires them to
        sign in again.
      </p>

      {formError ? (
        <InlineMessage tone="error" className="mt-4">
          {formError}
        </InlineMessage>
      ) : null}

      <div className="mt-5 max-w-[720px] space-y-5">
        {mode === 'create' ? (
          <FormField
            id="role-key"
            label="Role key"
            error={errors.key}
            hint="2–64 lowercase letters, numbers, underscores or hyphens, starting with a letter. The key cannot be changed later."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                name="key"
                type="text"
                autoComplete="off"
                value={form.key}
                onChange={(event) => updateField('key', event.target.value)}
                className="admin-field font-mono"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        ) : (
          <div>
            <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Role key
            </p>
            <p className="mt-1.5 font-mono text-sm text-ink">{role?.key}</p>
          </div>
        )}

        <FormField id="role-name" label="Name" error={errors.name} required>
          {({ id, describedBy, invalid, required }) => (
            <input
              id={id}
              name="name"
              type="text"
              autoComplete="off"
              required={required}
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              className="admin-field"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="role-description"
          label="Description"
          error={errors.description}
          optional
          hint="Shown in role pickers and People labels."
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="description"
              rows={3}
              maxLength={500}
              value={form.description}
              onChange={(event) =>
                updateField('description', event.target.value)
              }
              className="admin-field h-auto min-h-[96px] resize-y py-3"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <InlineMessage tone="info">
          You can only grant permissions you already hold. The API rejects
          any attempt to grant or manage permissions outside your own
          effective permissions.
        </InlineMessage>

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold">Permissions</h3>
            <p className="text-[13px] text-ink-muted">
              {form.permissions.length} selected
            </p>
          </div>
          {errors.permissions ? (
            <p role="alert" className="mt-2 text-[13px] font-medium text-danger">
              {errors.permissions}
            </p>
          ) : null}
          <div className="mt-4 space-y-4">
            {(catalogue?.groups || []).map((group) => (
              <fieldset
                key={group.key}
                className="rounded-2xl border border-line-soft p-4"
              >
                <legend className="px-1 text-sm font-semibold text-ink">
                  {group.label}
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {group.permissions.map((permission) => {
                    const id = `role-permission-${permission.key.replace(/[^a-z0-9_-]/gi, '-')}`;
                    return (
                      <label
                        key={permission.key}
                        htmlFor={id}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border border-line-soft bg-paper p-3 text-sm text-ink"
                      >
                        <input
                          id={id}
                          type="checkbox"
                          checked={form.permissions.includes(permission.key)}
                          onChange={() => togglePermission(permission.key)}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-control text-ink focus:ring-ink/30"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium">
                            {permission.label}
                          </span>
                          <span className="mt-0.5 block break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                            {permission.key}
                          </span>
                          <Badge
                            tone={RISK_TONES[permission.risk] || 'neutral'}
                            className="mt-1.5"
                          >
                            {permission.risk} risk
                          </Badge>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {mode === 'create' ? 'Create role' : 'Save role'}
        </Button>
      </div>
    </form>
  );
}
