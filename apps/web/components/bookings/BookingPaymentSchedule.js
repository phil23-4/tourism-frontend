import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { clientRequest } from '../../lib/client-request';
import {
  bookingDateKey,
  bookingFinancialErrorMessage,
  depositScheduleSummary,
  formatBookingDateTime,
  paymentScheduleEligibility,
  validatePaymentScheduleRequest,
} from '../../lib/bookings';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

const STATUS_TONES = {
  pending_deposit: 'bg-[#fdf3e7] text-[#8a4b12]',
  deposit_paid: 'bg-accent-soft text-accent-dark',
  completed: 'bg-accent-soft text-accent-dark',
  cancelled: 'bg-[#fdf0ed] text-[#8f2d1e]',
};

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="tabular-nums font-medium text-ink">{value}</dd>
    </div>
  );
}

function dateText(value) {
  return formatBookingDateTime(value) || '—';
}

function ScheduleBadge({ status, label }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] ${
        STATUS_TONES[status] || 'bg-[#f3f1eb] text-ink-muted'
      }`}
    >
      {label}
    </span>
  );
}

// Read-only view of the booking payment schedule. W3-1 deliberately does not
// create or mutate schedules; the API is always the source of the amounts and
// dates shown here.
export default function BookingPaymentSchedule({
  booking,
  bookingId,
  refreshKey = 0,
  currency = 'USD',
  onScheduleCreated,
}) {
  const router = useRouter();
  const [status, setStatus] = useState('loading');
  const [schedule, setSchedule] = useState(null);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [depositPercentage, setDepositPercentage] = useState('');
  const [balanceDueAt, setBalanceDueAt] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createNotice, setCreateNotice] = useState('');
  const [attemptKey, setAttemptKey] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await clientRequest(
          `/api/bookings/${encodeURIComponent(bookingId)}/payment-schedule`,
          { signal: controller.signal }
        );

        if (!active) return;

        setSchedule(payload?.schedule || null);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              `/account/bookings/${bookingId}`,
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setError(
          requestError?.message ||
            'We could not load the payment schedule. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      controller.abort();
      active = false;
    };
  }, [bookingId, refreshKey, retryKey, router]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (creating) return;

    const validation = validatePaymentScheduleRequest(
      { depositPercentage, balanceDueAt },
      { departureDate: booking?.departureDate }
    );

    if (!validation.valid) {
      setCreateError(Object.values(validation.errors)[0]);
      return;
    }

    let key = attemptKey;

    if (!key) {
      key =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `booking-schedule-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setAttemptKey(key);
    }

    setCreating(true);
    setCreateError('');

    try {
      const payload = await clientRequest(
        `/api/bookings/${encodeURIComponent(bookingId)}/payment-schedule`,
        {
          method: 'POST',
          headers: { 'Idempotency-Key': key },
          body: validation.value,
        }
      );

      setAttemptKey('');
      setDepositPercentage('');
      setBalanceDueAt('');
      setCreateNotice('Your payment schedule has been set up.');
      setSchedule(payload?.schedule || null);
      setStatus('ready');
      onScheduleCreated?.();
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath(
            `/account/bookings/${bookingId}`,
            sessionNoticeFromError(requestError)
          )
        );
        return;
      }

      if (
        requestError?.status !== 0 &&
        requestError?.errorCode !== 'NETWORK_ERROR' &&
        requestError?.errorCode !== 'IDEMPOTENCY_IN_PROGRESS'
      ) {
        setAttemptKey('');
      }

      setCreateError(
        bookingFinancialErrorMessage(
          requestError,
          'We could not create a payment schedule. Please try again.'
        )
      );
    } finally {
      setCreating(false);
    }
  };

  if (status === 'loading') {
    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-label="Payment schedule"
      >
        <div role="status" aria-live="polite">
          <p className="text-sm font-semibold text-ink">Payment schedule</p>
          <p className="mt-2 text-sm text-ink-muted">
            Loading your payment schedule…
          </p>
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-label="Payment schedule"
      >
        <div role="alert">
          <p className="text-sm font-semibold text-ink">Payment schedule</p>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            {error || 'We could not load the payment schedule.'}
          </p>
          <button
            type="button"
            onClick={() => setRetryKey((key) => key + 1)}
            className="btn-outline btn-sm mt-4"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (!schedule) {
    const eligibility = paymentScheduleEligibility(booking);
    const departureKey = booking?.departureDate
      ? bookingDateKey(booking.departureDate)
      : '';

    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-labelledby="booking-payment-schedule-heading"
      >
        <p className="eyebrow">Payments</p>
        <h3
          id="booking-payment-schedule-heading"
          className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink"
        >
          Payment schedule
        </h3>

        {!eligibility.eligible ? (
          <p className="mt-3 text-sm leading-6 text-ink-soft">
            {eligibility.message ||
              'No deposit schedule is set for this booking. Any payment you have made is shown in the price breakdown above.'}
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm leading-6 text-ink-soft">
              Split the outstanding balance into a deposit paid today and a
              balance paid by the due date you choose. No money is taken when
              you set up the schedule.
            </p>

            <form onSubmit={handleCreate} className="mt-5 max-w-md" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="payment-schedule-deposit" className="label">
                    Deposit percentage
                  </label>
                  <input
                    id="payment-schedule-deposit"
                    name="depositPercentage"
                    type="number"
                    min="1"
                    max="99"
                    step="1"
                    inputMode="numeric"
                    value={depositPercentage}
                    onChange={(event) => {
                      setDepositPercentage(event.target.value);
                      setAttemptKey('');
                      setCreateError('');
                    }}
                    className="field"
                    placeholder="e.g. 25"
                    aria-describedby="payment-schedule-deposit-hint"
                  />
                  <p
                    id="payment-schedule-deposit-hint"
                    className="mt-2 text-xs leading-5 text-ink-muted"
                  >
                    Between 1% and 99% of the outstanding balance.
                  </p>
                </div>

                <div>
                  <label htmlFor="payment-schedule-balance" className="label">
                    Balance due date
                  </label>
                  <input
                    id="payment-schedule-balance"
                    name="balanceDueAt"
                    type="date"
                    max={departureKey || undefined}
                    value={balanceDueAt}
                    onChange={(event) => {
                      setBalanceDueAt(event.target.value);
                      setAttemptKey('');
                      setCreateError('');
                    }}
                    className="field"
                    aria-describedby="payment-schedule-balance-hint"
                  />
                  <p
                    id="payment-schedule-balance-hint"
                    className="mt-2 text-xs leading-5 text-ink-muted"
                  >
                    Optional; choose a date on or before departure.
                  </p>
                </div>
              </div>

              {createError ? (
                <p
                  role="alert"
                  className="mt-3 text-sm leading-6 text-red-700"
                >
                  {createError}
                </p>
              ) : null}

              <button
                type="submit"
                className="btn-dark btn-sm mt-4"
                disabled={creating}
                aria-busy={creating}
              >
                {creating ? 'Setting up schedule…' : 'Set up payment schedule'}
              </button>
            </form>
          </>
        )}
      </section>
    );
  }

  const summary = depositScheduleSummary(schedule);
  const scheduleCurrency = schedule.currency || currency;
  const money = (value) =>
    value === null
      ? '—'
      : formatMinorAmount(value, scheduleCurrency) || '—';
  const completed = schedule.completedAt
    ? `Completed ${dateText(schedule.completedAt)}`
    : null;
  const cancelled = schedule.cancelledAt
    ? `Cancelled ${dateText(schedule.cancelledAt)}`
    : null;

  return (
    <section
      className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
      aria-labelledby="booking-payment-schedule-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Payments</p>
          <h3
            id="booking-payment-schedule-heading"
            className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink"
          >
            Payment schedule
          </h3>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            {summary.depositPercentage !== null
              ? `Your ${summary.depositPercentage}% deposit is followed by the remaining balance.`
              : 'Your scheduled deposit and balance payments.'}
          </p>
        </div>
        <ScheduleBadge
          status={summary.status}
          label={summary.statusLabel}
        />
      </div>

      {createNotice ? (
        <p
          role="status"
          className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark"
        >
          {createNotice}
        </p>
      ) : null}

      <div className="mt-5">
        <div
          className="h-2 overflow-hidden rounded-full bg-[#f3f1eb]"
          role="progressbar"
          aria-label="Payment schedule progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={summary.paidPercent}
        >
          <div
            className="h-full rounded-full bg-ink"
            style={{ width: `${summary.paidPercent}%` }}
          />
        </div>
        <p className="mt-2 text-xs leading-5 text-ink-muted">
          {summary.paidPercent}% of the scheduled total is paid
          {summary.totalPaidMinor !== null
            ? ` (${money(summary.totalPaidMinor)} of ${money(summary.totalMinor)})`
            : ''}
          .
        </p>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="rounded-2xl bg-[#f7f6f2] p-4 sm:p-5">
          <h4 className="text-sm font-semibold text-ink">Deposit</h4>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="Amount" value={money(summary.depositAmountMinor)} />
            <Row label="Paid" value={money(summary.depositPaidMinor)} />
            <Row
              label="Remaining"
              value={money(summary.depositRemainingMinor)}
            />
            <Row
              label="Due"
              value={
                schedule.depositDueAt
                  ? dateText(schedule.depositDueAt)
                  : '—'
              }
            />
          </dl>
        </div>

        <div className="rounded-2xl bg-[#f7f6f2] p-4 sm:p-5">
          <h4 className="text-sm font-semibold text-ink">Balance</h4>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="Amount" value={money(summary.balanceAmountMinor)} />
            <Row label="Paid" value={money(summary.balancePaidMinor)} />
            <Row
              label="Remaining"
              value={money(summary.balanceRemainingMinor)}
            />
            <Row
              label="Due"
              value={
                schedule.balanceDueAt
                  ? dateText(schedule.balanceDueAt)
                  : '—'
              }
            />
          </dl>
        </div>
      </div>

      <dl className="mt-5 grid gap-2 border-t border-[#f0ede7] pt-4 text-sm sm:grid-cols-2">
        <Row label="Scheduled total" value={money(summary.totalMinor)} />
        <Row label="Total remaining" value={money(summary.totalRemainingMinor)} />
      </dl>

      {summary.nextInstallment ? (
        <p className="mt-4 rounded-xl bg-[#f7f6f2] px-4 py-3 text-sm leading-6 text-ink-soft">
          <span className="font-medium text-ink">Next installment:</span>{' '}
          {summary.nextInstallment.label}{' '}
          {money(summary.nextInstallment.amountMinor)}
          {summary.nextInstallment.dueAt
            ? `, due ${dateText(summary.nextInstallment.dueAt)}`
            : ''}
          .
        </p>
      ) : summary.status === 'completed' ? (
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          All scheduled payments are complete.
        </p>
      ) : summary.status === 'cancelled' ? (
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          This payment schedule has been cancelled.
        </p>
      ) : null}

      {completed || cancelled ? (
        <p className="mt-3 text-xs leading-5 text-ink-muted">
          {[completed, cancelled].filter(Boolean).join(' · ')}
        </p>
      ) : null}
    </section>
  );
}
