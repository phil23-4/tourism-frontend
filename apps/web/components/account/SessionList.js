import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { clientRequest } from '../../lib/client-request';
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
  if (!value) return 'Unknown';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return DATE_TIME_FORMAT.format(date);
}

function deviceSummary(userAgent) {
  if (!userAgent || typeof userAgent !== 'string') return 'Unknown device';

  const ua = userAgent;
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : '';

  const platform = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS device'
    : /Android/i.test(ua)
      ? 'Android device'
      : /Mac OS X|Macintosh/i.test(ua)
        ? 'Mac'
        : /Windows/i.test(ua)
          ? 'Windows PC'
          : /Linux/i.test(ua)
            ? 'Linux device'
            : '';

  const parts = [browser, platform].filter(Boolean);

  return parts.length ? parts.join(' on ') : ua.slice(0, 80);
}

export default function SessionList({ refreshKey = 0 }) {
  const router = useRouter();
  const hasLoaded = useRef(false);
  const [status, setStatus] = useState('loading');
  const [sessions, setSessions] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [confirmId, setConfirmId] = useState('');
  const [confirmAll, setConfirmAll] = useState(false);
  const [pendingId, setPendingId] = useState('');
  const [revokingAll, setRevokingAll] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      if (!hasLoaded.current) setStatus('loading');
      setLoadError('');

      try {
        const payload = await clientRequest('/api/account/sessions', {
          signal: controller.signal,
        });

        if (!active) return;

        setSessions(Array.isArray(payload?.sessions) ? payload.sessions : []);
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

        setLoadError(
          requestError?.message || 'We could not load your active sessions.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, refreshKey, router]);

  async function revokeSession(sessionId) {
    if (pendingId || revokingAll) return;

    setPendingId(sessionId);
    setActionError('');
    setNotice('');

    try {
      await clientRequest(`/api/account/sessions/${sessionId}`, {
        method: 'DELETE',
      });

      setConfirmId('');
      setNotice('That session has been signed out.');
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      if (isSessionExpiredError(requestError)) {
        router.replace(
          signInPath(NEXT_PATH, sessionNoticeFromError(requestError))
        );
        return;
      }

      // The session may have ended in another tab. Refresh so the list is
      // accurate instead of leaving a stale row behind.
      if (requestError?.status === 404) {
        setConfirmId('');
        setNotice(
          requestError?.message ||
            'That session had already ended. The list has been refreshed.'
        );
        setReloadKey((key) => key + 1);
        return;
      }

      setActionError(
        requestError?.message ||
          'We could not sign out that session. Please try again.'
      );
    } finally {
      setPendingId('');
    }
  }

  async function revokeOtherSessions() {
    if (pendingId || revokingAll) return;

    setRevokingAll(true);
    setActionError('');
    setNotice('');

    try {
      const payload = await clientRequest(
        '/api/account/sessions?keepCurrent=true',
        { method: 'DELETE' }
      );

      const revoked = Math.max(0, Number(payload?.revoked) || 0);

      setConfirmAll(false);
      setNotice(
        revoked > 0
          ? `Signed out ${revoked} other ${
              revoked === 1 ? 'session' : 'sessions'
            }.`
          : 'There were no other sessions to sign out.'
      );
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      if (isSessionExpiredError(requestError)) {
        router.replace(
          signInPath(NEXT_PATH, sessionNoticeFromError(requestError))
        );
        return;
      }

      setActionError(
        requestError?.message ||
          'We could not sign out your other sessions. Please try again.'
      );
    } finally {
      setRevokingAll(false);
    }
  }

  function startConfirm(sessionId) {
    setConfirmId(sessionId);
    setConfirmAll(false);
    setActionError('');
    setNotice('');
  }

  function startConfirmAll() {
    setConfirmAll(true);
    setConfirmId('');
    setActionError('');
    setNotice('');
  }

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your active sessions…</p>
        {[0, 1].map((index) => (
          <div
            key={index}
            className="rounded-2xl border border-[#ebe8e1] bg-white p-5 sm:p-6"
          >
            <div className="h-4 w-40 animate-pulse rounded-full bg-[#eeeae2]" />
            <div className="mt-3 h-3 w-56 max-w-full animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="h-4 animate-pulse rounded-full bg-[#f7f6f2]" />
              <div className="h-4 animate-pulse rounded-full bg-[#f7f6f2]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5"
      >
        <p className="text-sm leading-6 text-ink-soft">
          {loadError || 'We could not load your active sessions.'}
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

  const otherCount = sessions.filter((session) => session.current !== true).length;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-xl text-sm leading-6 text-ink-soft">
          These are the devices signed in to your account. Sign out any session
          you do not recognise.
        </p>

        {otherCount > 0 ? (
          <div className="shrink-0">
            {confirmAll ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs leading-5 text-ink-muted">
                  Sign out {otherCount} other{' '}
                  {otherCount === 1 ? 'session' : 'sessions'}?
                </span>
                <button
                  type="button"
                  onClick={revokeOtherSessions}
                  className="btn-dark btn-sm bg-[#8f2d1e] hover:bg-[#7a2619]"
                  disabled={revokingAll}
                  aria-busy={revokingAll}
                >
                  {revokingAll ? 'Signing out…' : 'Sign out other sessions'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAll(false)}
                  className="btn-outline btn-sm"
                  disabled={revokingAll}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startConfirmAll}
                className="btn-outline btn-sm"
                disabled={revokingAll}
              >
                Sign out all other sessions
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs leading-5 text-ink-muted">
            You are only signed in on this device.
          </p>
        )}
      </div>

      <div aria-live="polite">
        {notice ? <FormMessage success={notice} /> : null}
      </div>
      {actionError ? <FormMessage error={actionError} /> : null}

      {sessions.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-5">
          <p className="text-sm leading-6 text-ink-soft">
            No active sessions were found. This can happen just after a session
            expires.
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn-outline btn-sm mt-3"
          >
            Refresh
          </button>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3">
          {sessions.map((session) => {
            const summary = deviceSummary(session.userAgent);

            return (
              <li
                key={session.id}
                className="rounded-2xl border border-[#ebe8e1] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-ink">{summary}</p>
                    <p className="mt-1 break-words text-xs leading-5 text-ink-muted">
                      {session.userAgent || 'No device information was recorded.'}
                    </p>
                  </div>
                  {session.current === true ? (
                    <span className="inline-flex shrink-0 rounded-full bg-accent-soft px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-accent-dark">
                      Current session
                    </span>
                  ) : null}
                </div>

                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      IP address
                    </dt>
                    <dd className="mt-1 break-words text-ink">
                      {session.ipAddress || 'Unknown'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      Signed in
                    </dt>
                    <dd className="mt-1 text-ink">
                      {formatDateTime(session.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      Last used
                    </dt>
                    <dd className="mt-1 text-ink">
                      {formatDateTime(session.lastUsedAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      Expires
                    </dt>
                    <dd className="mt-1 text-ink">
                      {formatDateTime(session.expiresAt)}
                    </dd>
                  </div>
                </dl>

                {session.current !== true ? (
                  <div className="mt-4">
                    {confirmId === session.id ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <p className="text-sm text-ink-soft">
                          Sign this device out of your account?
                        </p>
                        <button
                          type="button"
                          onClick={() => revokeSession(session.id)}
                          className="btn-dark btn-sm bg-[#8f2d1e] hover:bg-[#7a2619]"
                          disabled={pendingId === session.id}
                          aria-busy={pendingId === session.id}
                        >
                          {pendingId === session.id
                            ? 'Signing out…'
                            : 'Sign out this session'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId('')}
                          className="btn-outline btn-sm"
                          disabled={pendingId === session.id}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startConfirm(session.id)}
                        className="btn-outline btn-sm"
                        aria-label={`Sign out ${summary}`}
                      >
                        Sign out
                      </button>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
