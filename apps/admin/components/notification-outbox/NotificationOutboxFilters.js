import { useEffect, useState } from 'react';
import { Button, FormField } from '../ui';
import {
  EMPTY_NOTIFICATION_FILTERS,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_CHANNEL_LABELS,
  NOTIFICATION_OUTBOX_PAGE_SIZE,
  NOTIFICATION_RECIPIENT_MAX_LENGTH,
  NOTIFICATION_STATUSES,
  NOTIFICATION_STATUS_LABELS,
  NOTIFICATION_TEMPLATE_MAX_LENGTH,
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPE_LABELS,
  validateNotificationListQuery,
} from '../../lib/notification-outbox';

function trimmedDraft(draft) {
  const next = { ...EMPTY_NOTIFICATION_FILTERS };

  for (const key of Object.keys(EMPTY_NOTIFICATION_FILTERS)) {
    const raw = draft?.[key];
    next[key] = typeof raw === 'string' ? raw.trim() : '';
  }

  next.from = typeof draft?.from === 'string' ? draft.from : '';
  next.to = typeof draft?.to === 'string' ? draft.to : '';

  return next;
}

export default function NotificationOutboxFilters({
  value,
  onApply,
  loading = false,
}) {
  const [draft, setDraft] = useState(() => ({
    ...EMPTY_NOTIFICATION_FILTERS,
    ...(value || {}),
  }));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setDraft({ ...EMPTY_NOTIFICATION_FILTERS, ...(value || {}) });
    setErrors({});
  }, [value]);

  const update = (field) => (event) => {
    const next = event.target.value;
    setDraft((current) => ({ ...current, [field]: next }));
    setErrors((current) => {
      if (!current[field]) return current;
      const rest = { ...current };
      delete rest[field];
      return rest;
    });
  };

  const submit = (event) => {
    event.preventDefault();

    const next = trimmedDraft(draft);
    const validation = validateNotificationListQuery({
      ...next,
      page: 1,
      limit: NOTIFICATION_OUTBOX_PAGE_SIZE,
    });

    setErrors(validation.errors);

    if (!validation.valid) return;

    onApply?.(next);
  };

  const clear = () => {
    setDraft(EMPTY_NOTIFICATION_FILTERS);
    setErrors({});
    onApply?.(EMPTY_NOTIFICATION_FILTERS);
  };

  return (
    <form
      onSubmit={submit}
      className="admin-panel p-5 sm:p-6"
      aria-label="Filter notification outbox"
      noValidate
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <FormField
          id="notification-filter-status"
          label="Status"
          error={errors.status}
        >
          {({ id, describedBy }) => (
            <select
              id={id}
              value={draft.status}
              onChange={update('status')}
              className="admin-field"
              aria-describedby={describedBy}
            >
              <option value="">All statuses</option>
              {NOTIFICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {NOTIFICATION_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="notification-filter-type"
          label="Type"
          error={errors.type}
        >
          {({ id, describedBy }) => (
            <select
              id={id}
              value={draft.type}
              onChange={update('type')}
              className="admin-field"
              aria-describedby={describedBy}
            >
              <option value="">All types</option>
              {NOTIFICATION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {NOTIFICATION_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="notification-filter-channel"
          label="Channel"
          error={errors.channel}
        >
          {({ id, describedBy }) => (
            <select
              id={id}
              value={draft.channel}
              onChange={update('channel')}
              className="admin-field"
              aria-describedby={describedBy}
            >
              <option value="">All channels</option>
              {NOTIFICATION_CHANNELS.map((channel) => (
                <option key={channel} value={channel}>
                  {NOTIFICATION_CHANNEL_LABELS[channel]}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="notification-filter-template"
          label="Template"
          error={errors.template}
        >
          {({ id, describedBy }) => (
            <input
              id={id}
              type="text"
              value={draft.template}
              onChange={update('template')}
              maxLength={NOTIFICATION_TEMPLATE_MAX_LENGTH}
              placeholder="e.g. booking-confirmation"
              className="admin-field"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="notification-filter-recipient"
          label="Recipient"
          error={errors.recipient}
          hint="Email address or phone number used for delivery."
        >
          {({ id, describedBy }) => (
            <input
              id={id}
              type="text"
              value={draft.recipient}
              onChange={update('recipient')}
              maxLength={NOTIFICATION_RECIPIENT_MAX_LENGTH}
              placeholder="name@example.com"
              className="admin-field"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="notification-filter-booking"
          label="Booking id"
          error={errors.booking}
        >
          {({ id, describedBy }) => (
            <input
              id={id}
              type="text"
              value={draft.booking}
              onChange={update('booking')}
              placeholder="24-character object id"
              autoComplete="off"
              spellCheck={false}
              className="admin-field font-mono text-[12px]"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <FormField
          id="notification-filter-user"
          label="User id"
          error={errors.user}
        >
          {({ id, describedBy }) => (
            <input
              id={id}
              type="text"
              value={draft.user}
              onChange={update('user')}
              placeholder="24-character object id"
              autoComplete="off"
              spellCheck={false}
              className="admin-field font-mono text-[12px]"
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField
            id="notification-filter-from"
            label="From"
            error={errors.from}
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                type="datetime-local"
                value={draft.from}
                onChange={update('from')}
                className="admin-field"
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="notification-filter-to"
            label="To"
            error={errors.to}
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                type="datetime-local"
                value={draft.to}
                onChange={update('to')}
                className="admin-field"
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>
      </div>

      <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
        The <span className="font-medium">From</span> bound is inclusive and the{' '}
        <span className="font-medium">To</span> bound is exclusive, matching how
        the API filters creation time.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={loading}>
          Apply filters
        </Button>
        <Button type="button" size="sm" variant="soft" onClick={clear}>
          Clear filters
        </Button>
      </div>
    </form>
  );
}
