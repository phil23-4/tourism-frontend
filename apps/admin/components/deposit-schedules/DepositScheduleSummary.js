import Link from 'next/link';
import { Money } from '../ui';
import DepositScheduleStatusBadge from './DepositScheduleStatusBadge';
import {
  depositScheduleBookingId,
  depositSchedulePercentageLabel,
  formatDepositScheduleDateTime,
} from '../../lib/deposit-schedules';

function identifierLabel(value) {
  if (!value) return '—';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const id = value.id || value._id;
    return id ? String(id) : '—';
  }
  return '—';
}

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm leading-[22px] text-ink">
        {children === null || children === undefined || children === ''
          ? '—'
          : children}
      </dd>
    </div>
  );
}

const TIMESTAMP_FIELDS = [
  ['Created', 'createdAt'],
  ['Updated', 'updatedAt'],
  ['Deposit paid', 'depositPaidAt'],
  ['Balance paid', 'balancePaidAt'],
  ['Completed', 'completedAt'],
  ['Cancelled', 'cancelledAt'],
];

export default function DepositScheduleSummary({ schedule }) {
  const bookingId = depositScheduleBookingId(schedule);
  const currency = schedule?.currency || 'USD';

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="deposit-schedule-summary-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">Deposit schedule</p>
          <h2
            id="deposit-schedule-summary-heading"
            className="mt-1 text-lg font-semibold"
          >
            Schedule summary
          </h2>
        </div>
        <DepositScheduleStatusBadge status={schedule?.status} />
      </div>

      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <DetailItem label="Schedule ID">
          <span className="break-all font-mono text-[13px]">
            {identifierLabel(schedule?.id)}
          </span>
        </DetailItem>
        <DetailItem label="Booking">
          {bookingId ? (
            <Link
              href={`/bookings/${encodeURIComponent(bookingId)}`}
              className="break-all font-mono text-[13px] underline underline-offset-4"
            >
              {bookingId}
            </Link>
          ) : (
            '—'
          )}
        </DetailItem>
        <DetailItem label="Currency">{schedule?.currency || '—'}</DetailItem>
        <DetailItem label="Total">
          <Money
            amount={schedule?.totalMinor}
            currency={currency}
            minor
            className="font-medium text-ink"
          />
        </DetailItem>
        <DetailItem label="Deposit percentage">
          {depositSchedulePercentageLabel(schedule?.depositPercentage)}
        </DetailItem>
        <DetailItem label="Deposit amount">
          <Money
            amount={schedule?.depositAmountMinor}
            currency={currency}
            minor
          />
        </DetailItem>
        <DetailItem label="Balance amount">
          <Money
            amount={schedule?.balanceAmountMinor}
            currency={currency}
            minor
          />
        </DetailItem>
        <DetailItem label="User ID">
          <span className="break-all font-mono text-[13px]">
            {identifierLabel(schedule?.user)}
          </span>
        </DetailItem>
        <DetailItem label="Deposit due">
          {formatDepositScheduleDateTime(schedule?.depositDueAt)}
        </DetailItem>
        <DetailItem label="Balance due">
          {formatDepositScheduleDateTime(schedule?.balanceDueAt)}
        </DetailItem>
        <DetailItem label="Created by">
          <span className="break-all font-mono text-[13px]">
            {identifierLabel(schedule?.createdBy)}
          </span>
        </DetailItem>
        <DetailItem label="Updated by">
          <span className="break-all font-mono text-[13px]">
            {identifierLabel(schedule?.updatedBy)}
          </span>
        </DetailItem>
      </dl>

      <div className="mt-6 border-t border-line-soft pt-5">
        <h3 className="text-sm font-semibold text-ink">Timestamps</h3>
        <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {TIMESTAMP_FIELDS.map(([label, key]) => (
            <DetailItem key={key} label={label}>
              {formatDepositScheduleDateTime(schedule?.[key])}
            </DetailItem>
          ))}
        </dl>
      </div>
    </section>
  );
}
