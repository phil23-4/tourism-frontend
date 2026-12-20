import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Badge,
  Button,
  ConfirmDialog,
  ErrorState,
  FormField,
  InlineMessage,
  Skeleton,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  SECURITY_SECTION_LABELS,
  buildSecurityPolicyUpdate,
  normalizeSecurityPolicy,
  toSecurityPolicyForm,
  validateSecurityPolicyForm,
} from '../../lib/security';
import { normalizeRoles, roleLabel } from '../../lib/users';

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return DATE_TIME_FORMAT.format(date);
}

function RoleChecks({ idPrefix, legend, hint, roles, selected, onToggle, error }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">{legend}</legend>
      {hint ? (
        <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">{hint}</p>
      ) : null}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {roles.map((role) => {
          const id = `${idPrefix}-${role.key}`;
          return (
            <label
              key={role.key}
              htmlFor={id}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-line-soft bg-paper p-3 text-sm text-ink"
            >
              <input
                id={id}
                type="checkbox"
                checked={selected.includes(role.key)}
                onChange={() => onToggle(role.key)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-control text-ink focus:ring-ink/30"
              />
              <span className="min-w-0">
                <span className="block font-medium">
                  {roleLabel(role.key, roles)}
                </span>
                <span className="block text-[12px] leading-[18px] text-ink-muted">
                  {role.key}
                  {role.isSystem ? ' · built-in' : ' · custom'}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

export default function SecurityPolicyForm({ canManage = true } = {}) {
  const router = useRouter();
  const [status, setStatus] = useState('loading');
  const [policy, setPolicy] = useState(null);
  const [roles, setRoles] = useState([]);
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingChanges, setPendingChanges] = useState(null);
  const [confirmError, setConfirmError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setLoadError('');

      try {
        const [policyPayload, rolesPayload] = await Promise.all([
          adminRequest('/api/admin/security/policy', {
            signal: controller.signal,
          }),
          // Viewing the policy does not necessarily grant roles.read. A
          // denied role catalogue should not hide the policy itself.
          adminRequest('/api/admin/roles', {
            signal: controller.signal,
          }).catch((error) => {
            if (error?.status === 401) throw error;
            return { roles: [] };
          }),
        ]);

        if (!active) return;

        if (!policyPayload?.policy) {
          throw new Error(
            'The API returned an unexpected security policy response.'
          );
        }

        const nextPolicy = normalizeSecurityPolicy(policyPayload.policy);
        const nextRoles = Array.isArray(rolesPayload?.roles)
          ? normalizeRoles(rolesPayload.roles)
          : [];

        setPolicy(nextPolicy);
        setRoles(nextRoles);
        setDraft(toSecurityPolicyForm(nextPolicy));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setLoadError(
          requestError?.message ||
            'We could not load the security policy. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router]);

  const updateDraft = (section, field, value) => {
    setDraft((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [field]: value,
      },
    }));
    setErrors((current) => ({
      ...current,
      [`${section}.${field}`]: undefined,
    }));
    setFormError('');
    setSuccess('');
  };

  const toggleRole = (section, field, roleKey) => {
    setDraft((current) => {
      const selected = current[section][field];
      const next = selected.includes(roleKey)
        ? selected.filter((entry) => entry !== roleKey)
        : [...selected, roleKey];
      return {
        ...current,
        [section]: {
          ...current[section],
          [field]: next,
        },
      };
    });
    setErrors((current) => ({
      ...current,
      [`${section}.${field}`]: undefined,
    }));
    setFormError('');
    setSuccess('');
  };

  const resetDraft = () => {
    if (!policy) return;
    setDraft(toSecurityPolicyForm(policy));
    setErrors({});
    setFormError('');
    setSuccess('');
  };

  const submit = (event) => {
    event.preventDefault();

    if (!canManage || saving || !policy || !draft) return;

    const validation = validateSecurityPolicyForm(draft, {
      roles,
      policy,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(
        Object.values(validation.errors)[0] || 'Check the security policy.'
      );
      setSuccess('');
      return;
    }

    const changes = buildSecurityPolicyUpdate(policy, validation.value);

    if (Object.keys(changes).length === 0) {
      setFormError('There are no security policy changes to save.');
      setSuccess('');
      return;
    }

    setErrors({});
    setFormError('');
    setConfirmError('');
    setPendingChanges(changes);
    setConfirmOpen(true);
  };

  const confirmSave = async () => {
    if (!canManage || saving || !pendingChanges) return;

    setSaving(true);
    setConfirmError('');

    try {
      const payload = await adminRequest('/api/admin/security/policy', {
        method: 'PATCH',
        body: pendingChanges,
      });

      if (!payload?.policy) {
        throw new Error(
          'The API returned an unexpected security policy response.'
        );
      }

      const nextPolicy = normalizeSecurityPolicy(payload.policy);
      setPolicy(nextPolicy);
      setDraft(toSecurityPolicyForm(nextPolicy));
      setPendingChanges(null);
      setConfirmOpen(false);
      setSuccess(
        payload.retentionChanged
          ? `Security policy version ${nextPolicy.version} saved. Audit retention was applied immediately.`
          : `Security policy version ${nextPolicy.version} saved.`
      );
    } catch (requestError) {
      if (requestError?.status === 401) {
        setConfirmOpen(false);
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setConfirmError(
        requestError?.message ||
          'We could not save the security policy. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <section className="admin-panel p-5 sm:p-6">
        <div role="status" aria-live="polite">
          <p className="sr-only">Loading security policy…</p>
          <Skeleton className="h-4 w-48" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      </section>
    );
  }

  if (status === 'error' || !policy || !draft) {
    return (
      <section className="admin-panel p-5 sm:p-6">
        <ErrorState
          title="We could not load the security policy."
          description={loadError}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </section>
    );
  }

  const updated = formatDateTime(policy.updatedAt);
  const changedSections = Object.keys(pendingChanges || {});

  return (
    <section className="admin-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Security policy</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Workspace-wide MFA, IP allowlist, session and audit retention
            rules. Changes create a new policy version.
          </p>
        </div>
        <Badge tone="neutral">Version {policy.version}</Badge>
      </div>

      <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
        {updated
          ? `Last updated ${updated}.`
          : 'This policy has not been updated yet.'}
      </p>

      {success ? (
        <InlineMessage tone="success" className="mt-4">
          {success}
        </InlineMessage>
      ) : null}
      {formError ? (
        <InlineMessage tone="error" className="mt-4">
          {formError}
        </InlineMessage>
      ) : null}

      <form onSubmit={submit} className="mt-5 space-y-6" noValidate>
        <div className="space-y-4 rounded-2xl border border-line-soft p-4 sm:p-5">
          <h3 className="text-base font-semibold">MFA policy</h3>
          <RoleChecks
            idPrefix="policy-mfa-role"
            legend="Roles required to enroll in MFA"
            hint="An account in these roles receives an enrollment gate until it sets up TOTP."
            roles={roles}
            selected={draft.mfa.requiredRoles}
            onToggle={(roleKey) =>
              toggleRole('mfa', 'requiredRoles', roleKey)
            }
            error={errors['mfa.requiredRoles']}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="policy-mfa-expiry"
              label="Challenge expiry (minutes)"
              error={errors['mfa.challengeExpiryMinutes']}
              hint="1–30 minutes"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="1"
                  max="30"
                  value={draft.mfa.challengeExpiryMinutes}
                  onChange={(event) =>
                    updateDraft(
                      'mfa',
                      'challengeExpiryMinutes',
                      event.target.value
                    )
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
            <FormField
              id="policy-mfa-attempts"
              label="Maximum challenge attempts"
              error={errors['mfa.maxAttempts']}
              hint="1–10 attempts"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="1"
                  max="10"
                  value={draft.mfa.maxAttempts}
                  onChange={(event) =>
                    updateDraft('mfa', 'maxAttempts', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-line-soft p-4 sm:p-5">
          <h3 className="text-base font-semibold">Admin IP allowlist</h3>
          <label
            htmlFor="policy-ip-enabled"
            className="flex cursor-pointer items-start gap-3 text-sm text-ink"
          >
            <input
              id="policy-ip-enabled"
              type="checkbox"
              checked={draft.adminIpAllowlist.enabled}
              onChange={(event) =>
                updateDraft('adminIpAllowlist', 'enabled', event.target.checked)
              }
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-control text-ink focus:ring-ink/30"
            />
            <span>
              <span className="block font-medium">Enable the IP allowlist</span>
              <span className="mt-1 block text-[13px] leading-[18px] text-ink-muted">
                When enabled, only addresses in the CIDR ranges below or the
                static environment ranges can use the protected roles.
              </span>
            </span>
          </label>

          <RoleChecks
            idPrefix="policy-ip-role"
            legend="Protected roles"
            hint="Choose which roles are restricted by the IP allowlist."
            roles={roles}
            selected={draft.adminIpAllowlist.roles}
            onToggle={(roleKey) =>
              toggleRole('adminIpAllowlist', 'roles', roleKey)
            }
            error={errors['adminIpAllowlist.roles']}
          />

          <FormField
            id="policy-ip-cidrs"
            label="Allowed IP addresses and CIDR ranges"
            error={errors['adminIpAllowlist.cidrs']}
            hint="One address or CIDR range per line, for example 203.0.113.10 or 10.0.0.0/24."
            optional
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                rows={4}
                value={draft.adminIpAllowlist.cidrsText}
                onChange={(event) =>
                  updateDraft(
                    'adminIpAllowlist',
                    'cidrsText',
                    event.target.value
                  )
                }
                className="admin-field h-auto min-h-[112px] resize-y py-3 font-mono text-[13px]"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <div className="rounded-xl bg-surface-muted p-3">
            <p className="text-[13px] font-medium text-ink">
              Static environment CIDRs
            </p>
            {policy.staticAdminIpCidrs.length ? (
              <ul className="mt-2 space-y-1 font-mono text-[13px] text-ink-soft">
                {policy.staticAdminIpCidrs.map((cidr) => (
                  <li key={cidr}>{cidr}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[13px] text-ink-muted">
                None configured. These are read-only and always allowed when
                the allowlist is enabled.
              </p>
            )}
            {policy.staticAdminIpCidrs.length ? (
              <p className="mt-2 text-[12px] leading-[18px] text-ink-muted">
                Static environment ranges are read-only and always allowed
                when the allowlist is enabled.
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-line-soft p-4 sm:p-5">
          <h3 className="text-base font-semibold">Session policy</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="policy-session-access"
              label="Access token minutes"
              error={errors['session.accessTokenMinutes']}
              hint="5–720 minutes"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="5"
                  max="720"
                  value={draft.session.accessTokenMinutes}
                  onChange={(event) =>
                    updateDraft(
                      'session',
                      'accessTokenMinutes',
                      event.target.value
                    )
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
            <FormField
              id="policy-session-refresh"
              label="Refresh token days"
              error={errors['session.refreshTokenDays']}
              hint="1–365 days"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="1"
                  max="365"
                  value={draft.session.refreshTokenDays}
                  onChange={(event) =>
                    updateDraft(
                      'session',
                      'refreshTokenDays',
                      event.target.value
                    )
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
            <FormField
              id="policy-session-idle"
              label="Idle timeout minutes"
              error={errors['session.idleTimeoutMinutes']}
              hint="0 disables the idle timeout. Maximum 10080 minutes."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="0"
                  max="10080"
                  value={draft.session.idleTimeoutMinutes}
                  onChange={(event) =>
                    updateDraft(
                      'session',
                      'idleTimeoutMinutes',
                      event.target.value
                    )
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
            <FormField
              id="policy-session-max"
              label="Maximum active sessions"
              error={errors['session.maxActiveSessions']}
              hint="0 means no limit. Maximum 100."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="number"
                  min="0"
                  max="100"
                  value={draft.session.maxActiveSessions}
                  onChange={(event) =>
                    updateDraft(
                      'session',
                      'maxActiveSessions',
                      event.target.value
                    )
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-line-soft p-4 sm:p-5">
          <h3 className="text-base font-semibold">Audit retention</h3>
          <FormField
            id="policy-audit-retention"
            label="Retention days"
            error={errors['audit.retentionDays']}
            hint="1–3650 days. Applying a shorter window can remove older audit events immediately."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="number"
                min="1"
                max="3650"
                value={draft.audit.retentionDays}
                onChange={(event) =>
                  updateDraft('audit', 'retentionDays', event.target.value)
                }
                className="admin-field max-w-[220px]"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>

        {canManage ? (
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={saving}>
              Review and save changes
            </Button>
            <Button type="button" variant="soft" onClick={resetDraft}>
              Reset changes
            </Button>
          </div>
        ) : (
          <InlineMessage tone="info">
            Read-only: your role cannot change the workspace security policy.
          </InlineMessage>
        )}
      </form>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (saving) return;
          setConfirmOpen(false);
          setConfirmError('');
          setPendingChanges(null);
        }}
        title={`Save security policy version ${policy.version + 1}?`}
        description="This changes workspace-wide security rules for every administrator and creates a new policy version."
        confirmLabel="Save policy"
        pendingLabel="Saving policy…"
        tone="default"
        pending={saving}
        error={confirmError}
        onConfirm={confirmSave}
      >
        <ul className="space-y-1 text-sm text-ink-soft">
          {changedSections.map((section) => (
            <li key={section}>· {SECURITY_SECTION_LABELS[section] || section}</li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
          Make sure you still have a way to sign in if you are tightening MFA
          or IP rules.
        </p>
      </ConfirmDialog>
    </section>
  );
}
