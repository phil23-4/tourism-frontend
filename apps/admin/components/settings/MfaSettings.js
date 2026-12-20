import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Badge,
  Button,
  ErrorState,
  FormField,
  InlineMessage,
  Skeleton,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { mfaChallengeExpiry } from '../../lib/mfa';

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

function RecoveryCodes({ codes }) {
  if (!codes?.length) return null;

  return (
    <ul className="grid grid-cols-2 gap-2 rounded-xl bg-surface-muted p-3 font-mono text-sm text-ink">
      {codes.map((code) => (
        <li key={code}>{code}</li>
      ))}
    </ul>
  );
}

export default function MfaSettings() {
  const router = useRouter();
  const [status, setStatus] = useState('loading');
  const [mfa, setMfa] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [flow, setFlow] = useState(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [recoveryContext, setRecoveryContext] = useState('');
  const [notice, setNotice] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setLoadError('');

      try {
        const payload = await adminRequest('/api/session/mfa/status', {
          signal: controller.signal,
        });

        if (!active) return;

        if (!payload?.mfa) {
          throw new Error('The API returned an unexpected MFA response.');
        }

        setMfa(payload.mfa);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setLoadError(
          requestError?.message ||
            'We could not load your MFA settings. Please try again.'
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

  const resetFlow = () => {
    setFlow(null);
    setPassword('');
    setCode('');
    setSetup(null);
    setRecoveryCodes([]);
    setRecoveryContext('');
    setFormError('');
  };

  const handleRequestError = (requestError, fallback) => {
    if (requestError?.status === 401 && !requestError?.errorCode) {
      router.replace('/signin');
      return;
    }

    setFormError(requestError?.message || fallback);
  };

  const startSetup = () => {
    resetFlow();
    setNotice('');
    setFlow('setup-password');
  };

  const startDisable = () => {
    resetFlow();
    setNotice('');
    setFlow('disable');
  };

  const startRegenerate = () => {
    resetFlow();
    setNotice('');
    setFlow('regenerate');
  };

  const handleSetup = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!password) {
      setFormError('Enter your current password.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await adminRequest('/api/session/mfa/setup', {
        method: 'POST',
        body: { password },
      });

      setSetup(payload);
      setPassword('');
      setCode('');
      setFlow('setup-code');
    } catch (requestError) {
      handleRequestError(
        requestError,
        'We could not start MFA setup. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!code.trim()) {
      setFormError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await adminRequest('/api/session/mfa/confirm', {
        method: 'POST',
        body: { code: code.trim() },
      });

      setRecoveryCodes(
        Array.isArray(payload?.recoveryCodes) ? payload.recoveryCodes : []
      );
      setRecoveryContext(
        'MFA is enabled. Save these one-time recovery codes in a safe place.'
      );
      setMfa((current) => ({
        ...(current || {}),
        enabled: true,
        recoveryCodesRemaining: Array.isArray(payload?.recoveryCodes)
          ? payload.recoveryCodes.length
          : 0,
        confirmedAt: new Date().toISOString(),
      }));
      setSetup(null);
      setCode('');
      setFlow('codes');
    } catch (requestError) {
      handleRequestError(
        requestError,
        'We could not confirm that code. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDisable = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!password || !code.trim()) {
      setFormError('Enter your current password and an authentication code.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await adminRequest('/api/session/mfa/disable', {
        method: 'POST',
        body: { password, code: code.trim() },
      });

      const revoked = Number(payload?.revokedSessions) || 0;
      setMfa({
        enabled: false,
        recoveryCodesRemaining: 0,
        confirmedAt: null,
      });
      resetFlow();
      setNotice(
        revoked > 0
          ? `MFA has been disabled for your account. ${revoked} other ${
              revoked === 1 ? 'session was' : 'sessions were'
            } signed out.`
          : 'MFA has been disabled for your account.'
      );
    } catch (requestError) {
      handleRequestError(
        requestError,
        'MFA could not be disabled. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!password || !code.trim()) {
      setFormError('Enter your current password and an authentication code.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await adminRequest('/api/session/mfa/recovery-codes', {
        method: 'POST',
        body: { password, code: code.trim() },
      });
      const codes = Array.isArray(payload?.recoveryCodes)
        ? payload.recoveryCodes
        : [];
      setRecoveryCodes(codes);
      setRecoveryContext(
        'New recovery codes generated. Previous recovery codes no longer work.'
      );
      setMfa((current) => ({
        ...(current || {}),
        recoveryCodesRemaining: codes.length,
      }));
      resetFlowFields();
      setFlow('codes');
    } catch (requestError) {
      handleRequestError(
        requestError,
        'Recovery codes could not be regenerated. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const resetFlowFields = () => {
    setPassword('');
    setCode('');
    setFormError('');
  };

  const finishCodes = () => {
    resetFlow();
    setReloadKey((key) => key + 1);
  };

  if (status === 'loading') {
    return (
      <section className="admin-panel p-5 sm:p-6">
        <div role="status" aria-live="polite">
          <p className="sr-only">Loading MFA settings…</p>
          <Skeleton className="h-4 w-44" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      </section>
    );
  }

  if (status === 'error' || !mfa) {
    return (
      <section className="admin-panel p-5 sm:p-6">
        <ErrorState
          title="We could not load your MFA settings."
          description={loadError}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </section>
    );
  }

  const enabled = mfa.enabled === true;
  const confirmedAt = formatDateTime(mfa.confirmedAt);
  const expires = setup?.expiresAt
    ? mfaChallengeExpiry(setup.expiresAt)
    : '';

  return (
    <section className="admin-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            Multi-factor authentication
          </h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Protect your administrator sign-in with an authenticator app and
            one-time recovery codes.
          </p>
        </div>
        <Badge tone={enabled ? 'positive' : 'warning'}>
          {enabled ? 'MFA enabled' : 'MFA not enabled'}
        </Badge>
      </div>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      {enabled ? (
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Status
            </dt>
            <dd className="mt-1.5 font-medium text-ink">Enabled</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Recovery codes remaining
            </dt>
            <dd className="mt-1.5 font-medium tabular-nums text-ink">
              {mfa.recoveryCodesRemaining}
            </dd>
          </div>
          {confirmedAt ? (
            <div>
              <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                Enabled since
              </dt>
              <dd className="mt-1.5 font-medium text-ink">{confirmedAt}</dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="mt-4 text-sm leading-[22px] text-ink-soft">
          MFA is not enabled for your account. Set it up now to add a second
          step to your next sign-in.
        </p>
      )}

      {flow === null ? (
        <div className="mt-5 flex flex-wrap gap-3">
          {enabled ? (
            <>
              <Button variant="secondary" onClick={startRegenerate}>
                Regenerate recovery codes
              </Button>
              <Button variant="danger-subtle" onClick={startDisable}>
                Disable MFA
              </Button>
            </>
          ) : (
            <Button onClick={startSetup}>Set up MFA</Button>
          )}
        </div>
      ) : null}

      {flow === 'setup-password' ? (
        <form onSubmit={handleSetup} className="mt-5 max-w-md space-y-4" noValidate>
          {formError ? <InlineMessage tone="error">{formError}</InlineMessage> : null}
          <FormField
            id="mfa-settings-password"
            label="Current password"
            hint="Confirm your password to generate a new TOTP setup key."
            required
          >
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
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={saving}>
              Continue
            </Button>
            <Button type="button" variant="soft" onClick={resetFlow}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {flow === 'setup-code' && setup ? (
        <form onSubmit={handleConfirm} className="mt-5 max-w-md space-y-4" noValidate>
          {formError ? <InlineMessage tone="error">{formError}</InlineMessage> : null}
          <div>
            <p className="text-sm font-medium text-ink">
              Add this account to your authenticator app
            </p>
            <code className="mt-3 block break-all rounded-xl bg-surface-muted p-3 text-sm text-ink">
              {setup.secret}
            </code>
            {setup.otpauthUrl ? (
              <a
                href={setup.otpauthUrl}
                className="mt-3 inline-block text-[13px] font-medium text-ink underline underline-offset-4"
              >
                Open in authenticator app
              </a>
            ) : null}
            {expires ? (
              <p className="mt-2 text-xs leading-5 text-ink-muted">
                This setup key expires at {expires}. If it expires, start
                again.
              </p>
            ) : null}
          </div>
          <FormField
            id="mfa-settings-code"
            label="Authentication code"
            hint="Enter the 6-digit code from your app."
            required
          >
            {({ id, describedBy, invalid, required }) => (
              <input
                id={id}
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required={required}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={saving}>
              Confirm and enable MFA
            </Button>
            <Button type="button" variant="soft" onClick={resetFlow}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {flow === 'disable' || flow === 'regenerate' ? (
        <form
          onSubmit={flow === 'disable' ? handleDisable : handleRegenerate}
          className="mt-5 max-w-md space-y-4"
          noValidate
        >
          {formError ? <InlineMessage tone="error">{formError}</InlineMessage> : null}
          <p className="text-sm leading-[22px] text-ink-soft">
            {flow === 'disable'
              ? 'Enter your password and a current authentication code to disable MFA. If security policy requires MFA for your role, this will be refused.'
              : 'Enter your password and a current authentication code to generate a new set of recovery codes. Existing codes will stop working.'}
          </p>
          <FormField id="mfa-settings-password" label="Current password" required>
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
          <FormField
            id="mfa-settings-code"
            label="Authentication code"
            hint="6-digit code or a recovery code."
            required
          >
            {({ id, describedBy, invalid, required }) => (
              <input
                id={id}
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required={required}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
          <div className="flex flex-wrap gap-3">
            <Button
              type="submit"
              variant={flow === 'disable' ? 'danger' : 'primary'}
              loading={saving}
            >
              {flow === 'disable' ? 'Disable MFA' : 'Regenerate codes'}
            </Button>
            <Button type="button" variant="soft" onClick={resetFlow}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}

      {flow === 'codes' ? (
        <div className="mt-5 space-y-4">
          <InlineMessage tone="info">{recoveryContext}</InlineMessage>
          <RecoveryCodes codes={recoveryCodes} />
          <Button type="button" onClick={finishCodes}>
            Done
          </Button>
        </div>
      ) : null}
    </section>
  );
}
