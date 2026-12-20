import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { clientRequest } from '../../lib/client-request';
import { mfaChallengeExpiry } from '../../lib/mfa';
import {
  isSessionExpiredError,
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';
import FormMessage from './FormMessage';

const NEXT_PATH = '/account/security';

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
  const [copied, setCopied] = useState(false);

  if (!Array.isArray(codes) || codes.length === 0) return null;

  async function copyCodes() {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
    } catch (error) {
      // Copying is a convenience; the codes remain visible on the page.
    }
  }

  return (
    <div>
      <ul
        aria-label="Recovery codes"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4 font-mono text-sm text-ink"
      >
        {codes.map((recoveryCode) => (
          <li key={recoveryCode}>{recoveryCode}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={copyCodes}
        className="btn-outline btn-sm mt-3"
      >
        {copied ? 'Copied to clipboard' : 'Copy recovery codes'}
      </button>
    </div>
  );
}

export default function MfaSettings({ onSecurityChanged }) {
  const router = useRouter();
  const hasLoaded = useRef(false);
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
      if (!hasLoaded.current) setStatus('loading');
      setLoadError('');

      try {
        const payload = await clientRequest('/api/session/mfa/status', {
          signal: controller.signal,
        });

        if (!active) return;

        const next = payload?.mfa;

        if (!next || typeof next !== 'object') {
          throw new Error('The server returned an unexpected MFA status response.');
        }

        setMfa({
          enabled: next.enabled === true,
          recoveryCodesRemaining: Math.max(
            0,
            Number(next.recoveryCodesRemaining) || 0
          ),
          confirmedAt: next.confirmedAt || null,
        });
        hasLoaded.current = true;
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (isSessionExpiredError(requestError)) {
          router.replace(
            signInPath(NEXT_PATH, sessionNoticeFromError(requestError))
          );
          return;
        }

        if (!hasLoaded.current) {
          setLoadError(
            requestError?.message ||
              'We could not load your two-factor authentication settings.'
          );
          setStatus('error');
        } else {
          setFormError(
            requestError?.message ||
              'We could not refresh your two-factor authentication settings.'
          );
        }
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router]);

  function resetFlow() {
    setFlow(null);
    setPassword('');
    setCode('');
    setSetup(null);
    setRecoveryCodes([]);
    setRecoveryContext('');
    setFormError('');
  }

  function resetFlowFields() {
    setPassword('');
    setCode('');
    setFormError('');
  }

  function startFlow(nextFlow) {
    resetFlow();
    setNotice('');
    setFormError('');
    setFlow(nextFlow);
  }

  function handleRequestError(requestError, fallback) {
    if (isSessionExpiredError(requestError)) {
      router.replace(
        signInPath(NEXT_PATH, sessionNoticeFromError(requestError))
      );
      return;
    }

    setFormError(requestError?.message || fallback);
  }

  async function handleSetup(event) {
    event.preventDefault();

    if (saving) return;

    if (!password) {
      setFormError('Enter your current password.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await clientRequest('/api/session/mfa/setup', {
        method: 'POST',
        body: { password },
      });

      if (typeof payload?.secret !== 'string' || !payload.secret) {
        throw new Error('The server returned an unexpected setup response.');
      }

      setSetup(payload);
      setPassword('');
      setCode('');
      setFlow('setup-code');
    } catch (requestError) {
      handleRequestError(
        requestError,
        'We could not start two-factor setup. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirm(event) {
    event.preventDefault();

    if (saving) return;

    if (!code.trim()) {
      setFormError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await clientRequest('/api/session/mfa/confirm', {
        method: 'POST',
        body: { code: code.trim() },
      });

      const codes = Array.isArray(payload?.recoveryCodes)
        ? payload.recoveryCodes
        : [];

      setRecoveryCodes(codes);
      setRecoveryContext(
        'Two-factor authentication is enabled. Save these one-time recovery codes somewhere safe; they will not be shown again.'
      );
      setMfa({
        enabled: true,
        recoveryCodesRemaining: codes.length,
        confirmedAt: new Date().toISOString(),
      });
      setSetup(null);
      setPassword('');
      setCode('');
      setFlow('codes');
      setReloadKey((key) => key + 1);
      if (onSecurityChanged) onSecurityChanged();
    } catch (requestError) {
      handleRequestError(
        requestError,
        'We could not confirm that code. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable(event) {
    event.preventDefault();

    if (saving) return;

    if (!password || !code.trim()) {
      setFormError('Enter your current password and an authentication code.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await clientRequest('/api/session/mfa/disable', {
        method: 'POST',
        body: { password, code: code.trim() },
      });

      const revoked = Math.max(0, Number(payload?.revokedSessions) || 0);

      setMfa({
        enabled: false,
        recoveryCodesRemaining: 0,
        confirmedAt: null,
      });
      resetFlow();
      setNotice(
        revoked > 0
          ? `Two-factor authentication has been disabled. ${revoked} other ${
              revoked === 1 ? 'session was' : 'sessions were'
            } signed out.`
          : 'Two-factor authentication has been disabled.'
      );
      setReloadKey((key) => key + 1);
      if (onSecurityChanged) onSecurityChanged();
    } catch (requestError) {
      handleRequestError(
        requestError,
        'Two-factor authentication could not be disabled. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRegenerate(event) {
    event.preventDefault();

    if (saving) return;

    if (!password || !code.trim()) {
      setFormError('Enter your current password and an authentication code.');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      const payload = await clientRequest('/api/session/mfa/recovery-codes', {
        method: 'POST',
        body: { password, code: code.trim() },
      });

      const codes = Array.isArray(payload?.recoveryCodes)
        ? payload.recoveryCodes
        : [];

      setRecoveryCodes(codes);
      setRecoveryContext(
        'New recovery codes are ready. Your previous recovery codes no longer work.'
      );
      setMfa((current) => ({
        ...(current || {}),
        recoveryCodesRemaining: codes.length,
      }));
      resetFlowFields();
      setFlow('codes');
      setReloadKey((key) => key + 1);
      if (onSecurityChanged) onSecurityChanged();
    } catch (requestError) {
      handleRequestError(
        requestError,
        'Recovery codes could not be regenerated. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your two-factor authentication settings…</p>
        <div className="h-4 w-44 animate-pulse rounded-full bg-[#eeeae2]" />
        <div className="h-4 w-full animate-pulse rounded-full bg-[#f3f1eb]" />
        <div className="h-4 w-2/3 animate-pulse rounded-full bg-[#f3f1eb]" />
      </div>
    );
  }

  if (status === 'error' || !mfa) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5"
      >
        <p className="text-sm leading-6 text-ink-soft">
          {loadError ||
            'We could not load your two-factor authentication settings.'}
        </p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="btn-dark btn-sm mt-4"
        >
          Try again
        </button>
      </div>
    );
  }

  const enabled = mfa.enabled === true;
  const confirmedAt = formatDateTime(mfa.confirmedAt);
  const expires = setup?.expiresAt ? mfaChallengeExpiry(setup.expiresAt) : '';

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-xl text-sm leading-6 text-ink-soft">
          Add a second step to your sign-in with an authenticator app. A
          one-time code will be required after your password.
        </p>
        <span
          className={`inline-flex shrink-0 rounded-full px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] ${
            enabled
              ? 'bg-accent-soft text-accent-dark'
              : 'bg-[#fdf3e7] text-[#8a4b12]'
          }`}
        >
          {enabled ? 'Enabled' : 'Not enabled'}
        </span>
      </div>

      <div aria-live="polite">
        {notice ? <FormMessage success={notice} /> : null}
      </div>
      {formError ? <FormMessage error={formError} /> : null}

      {enabled ? (
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Status
            </dt>
            <dd className="mt-1 font-medium text-ink">Enabled</dd>
          </div>
          <div>
            <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Recovery codes remaining
            </dt>
            <dd className="mt-1 font-medium tabular-nums text-ink">
              {mfa.recoveryCodesRemaining}
            </dd>
          </div>
          {confirmedAt ? (
            <div>
              <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Enabled since
              </dt>
              <dd className="mt-1 font-medium text-ink">{confirmedAt}</dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          Two-factor authentication is not enabled for your account. Set it up
          to add a second step to your next sign-in.
        </p>
      )}

      {flow === null ? (
        <div className="mt-5 flex flex-wrap gap-3">
          {enabled ? (
            <>
              <button
                type="button"
                onClick={() => startFlow('regenerate')}
                className="btn-outline"
              >
                Regenerate recovery codes
              </button>
              <button
                type="button"
                onClick={() => startFlow('disable')}
                className="btn-outline"
              >
                Disable two-factor authentication
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => startFlow('setup-password')}
              className="btn-dark"
            >
              Set up two-factor authentication
            </button>
          )}
        </div>
      ) : null}

      {flow === 'setup-password' ? (
        <form onSubmit={handleSetup} className="mt-5 max-w-md space-y-4" noValidate>
          <div>
            <label htmlFor="account-mfa-password" className="label">
              Current password
            </label>
            <input
              id="account-mfa-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field"
              required
            />
            <p className="mt-2 text-xs leading-5 text-ink-muted">
              Confirm your password to generate a new setup key.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="btn-dark"
              disabled={saving}
              aria-busy={saving}
            >
              {saving ? 'Starting setup…' : 'Continue'}
            </button>
            <button
              type="button"
              onClick={resetFlow}
              className="btn-outline"
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {flow === 'setup-code' && setup ? (
        <form onSubmit={handleConfirm} className="mt-5 max-w-md space-y-4" noValidate>
          <div className="rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4">
            <p className="text-sm font-medium text-ink">
              1. Add this account to your authenticator app
            </p>
            <p className="mt-1 text-sm leading-6 text-ink-muted">
              Enter the setup key manually, or open the setup link.
            </p>
            <code className="mt-3 block break-all rounded-xl bg-white p-3 text-sm text-ink">
              {setup.secret}
            </code>
            {setup.otpauthUrl ? (
              <a
                href={setup.otpauthUrl}
                className="mt-3 inline-block text-sm font-medium text-ink underline underline-offset-4"
              >
                Open in authenticator app
              </a>
            ) : null}
            {expires ? (
              <p className="mt-2 text-xs leading-5 text-ink-muted">
                This setup key expires at {expires}. If it expires, start again.
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="account-mfa-code" className="label">
              2. Enter the code from your app
            </label>
            <input
              id="account-mfa-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="field"
              required
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className="btn-dark"
              disabled={saving}
              aria-busy={saving}
            >
              {saving ? 'Confirming…' : 'Confirm and enable'}
            </button>
            <button
              type="button"
              onClick={resetFlow}
              className="btn-outline"
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {flow === 'disable' || flow === 'regenerate' ? (
        <form
          onSubmit={flow === 'disable' ? handleDisable : handleRegenerate}
          className="mt-5 max-w-md space-y-4"
          noValidate
        >
          <p className="text-sm leading-6 text-ink-soft">
            {flow === 'disable'
              ? 'Enter your current password and an authentication code to turn off two-factor authentication. This also signs out all your other sessions. If security policy requires two-factor authentication for your account, it cannot be disabled.'
              : 'Enter your current password and an authentication code to generate a new set of recovery codes. Your old recovery codes will stop working.'}
          </p>
          <div>
            <label htmlFor="account-mfa-password" className="label">
              Current password
            </label>
            <input
              id="account-mfa-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="field"
              required
            />
          </div>
          <div>
            <label htmlFor="account-mfa-code" className="label">
              Authentication code
            </label>
            <input
              id="account-mfa-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="field"
              aria-describedby="account-mfa-code-hint"
              required
            />
            <p id="account-mfa-code-hint" className="mt-2 text-xs leading-5 text-ink-muted">
              6-digit code from your authenticator app, or a recovery code.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className={
                flow === 'disable'
                  ? 'btn-dark bg-[#8f2d1e] hover:bg-[#7a2619]'
                  : 'btn-dark'
              }
              disabled={saving}
              aria-busy={saving}
            >
              {saving
                ? flow === 'disable'
                  ? 'Disabling…'
                  : 'Regenerating…'
                : flow === 'disable'
                  ? 'Disable two-factor authentication'
                  : 'Regenerate recovery codes'}
            </button>
            <button
              type="button"
              onClick={resetFlow}
              className="btn-outline"
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {flow === 'codes' ? (
        <div className="mt-5 space-y-4">
          <FormMessage success={recoveryContext} />
          <RecoveryCodes codes={recoveryCodes} />
          <button type="button" onClick={resetFlow} className="btn-dark">
            I have saved these codes
          </button>
        </div>
      ) : null}
    </div>
  );
}
