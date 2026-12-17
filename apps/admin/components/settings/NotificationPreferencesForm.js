import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, ErrorState, InlineMessage, Skeleton } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  NOTIFICATION_PREFERENCE_OPTIONS,
  normalizeNotificationPreferences,
} from '../../lib/settings';

export default function NotificationPreferencesForm() {
  const router = useRouter();
  const [preferences, setPreferences] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          '/api/admin/notification-preferences',
          { signal: controller.signal }
        );

        if (!active) return;

        setPreferences(
          normalizeNotificationPreferences(payload?.preferences)
        );
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load notification preferences. Please try again.'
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

  const toggle = (key) => {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
    setSuccess('');
    setFormError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (saving || !preferences) return;

    setSaving(true);
    setFormError('');
    setSuccess('');

    try {
      const payload = await adminRequest(
        '/api/admin/notification-preferences',
        { method: 'PATCH', body: preferences }
      );

      setPreferences(
        normalizeNotificationPreferences(payload?.preferences)
      );
      setSuccess('Your notification preferences have been saved.');
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setFormError(
        requestError?.message ||
          'We could not save notification preferences. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-3">
        <p className="sr-only">Loading notification preferences…</p>
        {NOTIFICATION_PREFERENCE_OPTIONS.map((option) => (
          <div
            key={option.key}
            className="flex items-start justify-between gap-4 rounded-2xl border border-line-soft p-4"
          >
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-2 h-3 w-64 max-w-full" />
            </div>
            <Skeleton className="h-5 w-5 shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <ErrorState
        title="We could not load notification preferences."
        description={error}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    );
  }

  return (
    <form onSubmit={onSubmit}>
      {formError ? (
        <InlineMessage tone="error" className="mb-4">
          {formError}
        </InlineMessage>
      ) : null}
      {success ? (
        <InlineMessage tone="success" className="mb-4">
          {success}
        </InlineMessage>
      ) : null}

      <div className="space-y-3">
        {NOTIFICATION_PREFERENCE_OPTIONS.map((option) => {
          const descriptionId = `admin-notification-${option.key}-description`;

          return (
            <label
              key={option.key}
              htmlFor={`admin-notification-${option.key}`}
              className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-line-soft bg-surface-raised p-4 transition-colors hover:border-line-strong"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-ink">
                  {option.label}
                </span>
                <span
                  id={descriptionId}
                  className="mt-1 block text-[13px] leading-[18px] text-ink-muted"
                >
                  {option.description}
                </span>
              </span>
              <input
                id={`admin-notification-${option.key}`}
                name={option.key}
                type="checkbox"
                checked={Boolean(preferences?.[option.key])}
                onChange={() => toggle(option.key)}
                aria-describedby={descriptionId}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-field text-accent focus:ring-2 focus:ring-accent"
              />
            </label>
          );
        })}
      </div>

      <p className="mt-4 text-[13px] leading-[18px] text-ink-muted">
        Email notifications are sent to the address on your account. SMS and
        WhatsApp are optional and are only sent when a mobile number is saved.
      </p>

      <div className="mt-5">
        <Button type="submit" loading={saving}>
          Save preferences
        </Button>
      </div>
    </form>
  );
}
