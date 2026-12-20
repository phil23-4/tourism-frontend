import { Money } from '../ui';
import {
  depositScheduleAmounts,
  depositScheduleNextInstallment,
} from '../../lib/deposit-schedules';

function ProgressBar({ label, percent }) {
  const safe = Math.min(100, Math.max(0, Number(percent) || 0));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
      className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
    >
      <div
        className="h-full rounded-full bg-ink"
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

function ProgressSection({
  name,
  description,
  amountMinor,
  paidMinor,
  remainingMinor,
  percent,
  currency,
}) {
  return (
    <section className="rounded-2xl border border-line-soft bg-surface-raised p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">{name}</h3>
        <span className="text-[13px] font-medium tabular-nums text-ink-muted">
          {percent}% paid
        </span>
      </div>
      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
        {description}
      </p>
      <ProgressBar label={`${name} payment progress`} percent={percent} />
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Amount
          </dt>
          <dd className="mt-1.5 text-sm leading-[22px] text-ink">
            <Money amount={amountMinor} currency={currency} minor />
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Paid
          </dt>
          <dd className="mt-1.5 text-sm leading-[22px] text-ink">
            <Money amount={paidMinor} currency={currency} minor />
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Remaining
          </dt>
          <dd className="mt-1.5 text-sm leading-[22px] text-ink">
            <Money
              amount={remainingMinor}
              currency={currency}
              minor
              className="font-medium"
            />
          </dd>
        </div>
      </dl>
    </section>
  );
}

export default function DepositScheduleProgress({ schedule }) {
  const amounts = depositScheduleAmounts(schedule);
  const currency = schedule?.currency || 'USD';
  const next = depositScheduleNextInstallment(schedule);
  const cancelled = schedule?.status === 'cancelled';
  const scheduledTotalMinor =
    amounts.depositAmountMinor + amounts.balanceAmountMinor;

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="deposit-schedule-progress-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">Payment progress</p>
          <h2
            id="deposit-schedule-progress-heading"
            className="mt-1 text-lg font-semibold"
          >
            Deposit and balance
          </h2>
        </div>
        <p className="text-sm text-ink-muted">
          <span className="text-ink">
            <Money
              amount={amounts.paidMinor}
              currency={currency}
              minor
              className="font-medium"
            />
          </span>{' '}
          paid of{' '}
          <Money
            amount={scheduledTotalMinor}
            currency={currency}
            minor
            className="font-medium text-ink"
          />
        </p>
      </div>

      {cancelled ? (
        <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
          This schedule is cancelled. Paid amounts remain shown for
          reconciliation, and no further installment is scheduled.
        </p>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ProgressSection
          name="Deposit"
          description="Settled payments are applied to the deposit first."
          amountMinor={amounts.depositAmountMinor}
          paidMinor={amounts.depositPaidMinor}
          remainingMinor={amounts.depositRemainingMinor}
          percent={amounts.depositProgress}
          currency={currency}
        />
        <ProgressSection
          name="Balance"
          description="Remaining payments are applied once the deposit is covered."
          amountMinor={amounts.balanceAmountMinor}
          paidMinor={amounts.balancePaidMinor}
          remainingMinor={amounts.balanceRemainingMinor}
          percent={amounts.balanceProgress}
          currency={currency}
        />
      </div>

      <dl className="mt-5 grid gap-4 border-t border-line-soft pt-5 sm:grid-cols-3">
        <div>
          <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Total paid
          </dt>
          <dd className="mt-1.5 text-sm leading-[22px] text-ink">
            <Money
              amount={amounts.paidMinor}
              currency={currency}
              minor
              className="font-medium"
            />
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Total remaining
          </dt>
          <dd className="mt-1.5 text-sm leading-[22px] text-ink">
            <Money
              amount={amounts.remainingMinor}
              currency={currency}
              minor
              className="font-medium"
            />
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Next installment
          </dt>
          <dd className="mt-1.5 text-sm leading-[22px] text-ink">
            {next ? (
              <>
                <Money
                  amount={next.amountMinor}
                  currency={currency}
                  minor
                  className="font-medium"
                />
                <span className="text-ink-muted"> · {next.label}</span>
              </>
            ) : (
              <span className="text-ink-muted">
                {cancelled
                  ? 'None — schedule cancelled'
                  : 'None — schedule settled'}
              </span>
            )}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-[13px] leading-[18px] text-ink-muted">
        Progress reflects payments recorded by the API. The next installment is
        derived for guidance only and is not stored on the schedule.
      </p>
    </section>
  );
}
