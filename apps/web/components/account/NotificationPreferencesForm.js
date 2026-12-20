import { useEffect, useState } from 'react';
import { accountRequest } from '../../lib/account-client';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';
import FormMessage from './FormMessage';

const OPTIONS = [
  {
    key: 'bookingUpdates',
    title: 'Booking updates',
    description: 'Booking received, confirmed, cancelled and refunded emails.',
  },
  {
    key: 'reminders',
    title: 'Departure reminders',
    description: 'A reminder before an upcoming tour departure.',
  },
  {
    key: 'reviewRequests',
    title: 'Review requests',
    description: 'An invitation to review a tour after your trip.',
  },
  {
    key: 'sms',
    title: 'SMS notifications',
    description: 'Opt in to text messages. Requires a mobile number on your profile.',
  },
  {
    key: 'whatsapp',
    title: 'WhatsApp notifications',
    description: 'Opt in to WhatsApp messages. Requires a mobile number on your profile.',
  },
  {
    key: 'marketing',
    title: 'Announcements and offers',
    description:
      'Controlled announcements and travel offers. Off by default; we only send these when you opt in.',
  },
];

const FALLBACK_PREFERENCES = {
  bookingUpdates: true,
  reminders: true,
  reviewRequests: true,
  sms: false,
  whatsapp: false,
  marketing: false,
};

export default function NotificationPreferencesForm() {
  const [preferences, setPreferences] = useState(null);
  const [status, setStatus] = useState('loading');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await accountRequest('/api/account/notifications');

        if (!active) return;

        setPreferences(payload?.preferences || FALLBACK_PREFERENCES);
        setStatus('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError.status === 401) {
          window.location.assign(
            signInPath(
              '/account/notifications',
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setError(requestError.message);
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const toggle = (key) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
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
      const payload = await accountRequest('/api/account/notifications', {
        method: 'PATCH',
        body: preferences,
      });

      if (payload?.preferences) setPreferences(payload.preferences);
      setSuccess('Your notification preferences have been saved.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your notification preferences…</p>
        {OPTIONS.map((option) => (
          <div
            key={option.key}
            className="flex items-center justify-between gap-4 rounded-2xl border border-[#ebe8e1] p-4"
          >
            <div className="space-y-2">
              <div className="h-4 w-40 animate-pulse rounded-full bg-[#eeeae2]" />
              <div className="h-3 w-64 max-w-full animate-pulse rounded-full bg-[#f3f1eb]" />
            </div>
            <div className="h-5 w-5 animate-pulse rounded bg-[#f3f1eb]" />
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div role="alert" className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5">
        <p className="text-sm text-ink-soft">
          {error || 'We could not load your notification preferences.'}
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

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-3">
        {OPTIONS.map((option) => (
          <label
            key={option.key}
            htmlFor={`notification-${option.key}`}
            className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4 transition hover:border-[#d7d2c8]"
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium text-ink">
                {option.title}
              </span>
              <span
                id={`notification-${option.key}-description`}
                className="mt-1 block text-sm leading-6 text-ink-muted"
              >
                {option.description}
              </span>
            </span>
            <input
              id={`notification-${option.key}`}
              name={option.key}
              type="checkbox"
              checked={Boolean(preferences?.[option.key])}
              onChange={() => toggle(option.key)}
              aria-describedby={`notification-${option.key}-description`}
              className="mt-1 h-5 w-5 shrink-0 rounded border-[#cfc9bd] text-accent focus:ring-2 focus:ring-accent"
            />
          </label>
        ))}
      </div>

      <p className="mt-4 text-xs leading-5 text-ink-muted">
        Email notifications are sent to the address on your account. SMS and
        WhatsApp are optional and are only sent when a mobile number is saved.
      </p>

      <div className="mt-6">
        <button type="submit" className="btn-dark" disabled={saving} aria-busy={saving}>
          {saving ? 'Saving…' : 'Save notification preferences'}
        </button>
      </div>

      <FormMessage error={error} success={success} />
    </form>
  );
}
