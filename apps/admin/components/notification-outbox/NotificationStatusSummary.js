import { FilterChips } from '../ui';
import {
  NOTIFICATION_STATUSES,
  normalizeNotificationSummary,
  notificationStatusLabel,
} from '../../lib/notification-outbox';

export default function NotificationStatusSummary({
  summary,
  value = '',
  onSelect,
  loading = false,
}) {
  const counts = normalizeNotificationSummary(summary);
  const total = NOTIFICATION_STATUSES.reduce(
    (sum, status) => sum + counts[status],
    0
  );
  const options = [
    { value: '', label: 'All', count: total },
    ...NOTIFICATION_STATUSES.map((status) => ({
      value: status,
      label: notificationStatusLabel(status),
      count: counts[status],
    })),
  ];

  return (
    <section
      aria-label="Notification status counts"
      className="admin-panel p-5 sm:p-6"
      aria-busy={loading || undefined}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Delivery status</h2>
        <p className="text-[13px] text-ink-muted">
          Counts reflect the current filters except status.
        </p>
      </div>

      <FilterChips
        className="mt-4"
        label="Filter notifications by delivery status"
        options={options}
        value={value || ''}
        onChange={(next) => onSelect?.(next)}
      />
    </section>
  );
}
