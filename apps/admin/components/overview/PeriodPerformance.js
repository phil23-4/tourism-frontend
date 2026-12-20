import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import {
  Button,
  ErrorState,
  FormField,
  InlineMessage,
  Skeleton,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { formatRecoveryDateTime } from '../../lib/recovery';

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '180d', label: 'Last 180 days' },
  { value: '365d', label: 'Last 365 days' },
];

const CURRENCY_OPTIONS = [
  { value: '', label: 'All currencies' },
  { value: 'USD', label: 'USD' },
  { value: 'ZiG', label: 'ZiG' },
];

function count(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function percentage(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return '—';
  return `${Math.round(parsed * 1000) / 10}%`;
}

function PeriodKpi({ href, label, value, supporting }) {
  return (
    <Link
      href={href}
      className="group block rounded-2xl border border-line-soft bg-paper p-4 transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
    >
      <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </p>
      <p className="mt-3 text-[28px] font-semibold leading-none tabular-nums text-ink">
        {count(value)}
      </p>
      <p className="mt-2 text-[12px] leading-[18px] text-ink-muted">
        {supporting || '—'}
      </p>
    </Link>
  );
}

function RateRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="tabular-nums font-medium text-ink">
        {percentage(value)}
      </dd>
    </div>
  );
}

function formatPeriodBound(value) {
  return formatRecoveryDateTime(value) || value || '—';
}

// The overview's selected reporting period drives this period-scoped panel.
// All numbers and the resolved range come from the reporting registry (booking
// conversion + operating revenue); the legacy all-time summary cards above
// remain as before. Server defaults are read from the API catalogue and shown
// next to the controls.
export default function PeriodPerformance({ reloadKey = 0 }) {
  const router = useRouter();
  const [catalogueStatus, setCatalogueStatus] = useState('loading');
  const [catalogueError, setCatalogueError] = useState('');
  const [catalogueKey, setCatalogueKey] = useState(0);
  const [serverDefaults, setServerDefaults] = useState(null);
  const [draft, setDraft] = useState(null);
  const [applied, setApplied] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [runStatus, setRunStatus] = useState('idle');
  const [runError, setRunError] = useState('');
  const [conversion, setConversion] = useState(null);
  const [revenue, setRevenue] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadCatalogue() {
      setCatalogueStatus('loading');
      setCatalogueError('');

      try {
        const payload = await adminRequest('/api/admin/reports', {
          signal: controller.signal,
        });

        if (!active) return;

        const reports = Array.isArray(payload?.reports)
          ? payload.reports
          : [];
        const conversionDefinition = reports.find(
          (report) => report.key === 'analytics.conversion'
        );
        const revenueDefinition = reports.find(
          (report) => report.key === 'analytics.revenue'
        );

        if (!conversionDefinition || !revenueDefinition) {
          setCatalogueStatus('unavailable');
          return;
        }

        const defaults = {
          relativeRange:
            conversionDefinition.defaults?.relativeRange || '30d',
          timezone:
            conversionDefinition.defaults?.timezone || 'Africa/Harare',
          currency: '',
        };

        setServerDefaults(defaults);
        setDraft(defaults);
        setApplied({ ...defaults });
        setCatalogueStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setCatalogueError(
          requestError?.message ||
            'We could not load the report definitions. Please try again.'
        );
        setCatalogueStatus('error');
      }
    }

    loadCatalogue();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router, catalogueKey]);

  useEffect(() => {
    if (!applied) return undefined;

    let active = true;
    const controller = new AbortController();

    async function run() {
      setRunStatus('loading');
      setRunError('');

      const conversionParams = new URLSearchParams({
        relativeRange: applied.relativeRange,
        timezone: applied.timezone,
      });
      const revenueParams = new URLSearchParams({
        relativeRange: applied.relativeRange,
        timezone: applied.timezone,
      });
      if (applied.currency) revenueParams.set('currency', applied.currency);

      try {
        const [conversionPayload, revenuePayload] = await Promise.all([
          adminRequest(
            `/api/admin/reports/analytics.conversion/run?${conversionParams.toString()}`,
            { signal: controller.signal }
          ),
          adminRequest(
            `/api/admin/reports/analytics.revenue/run?${revenueParams.toString()}`,
            { signal: controller.signal }
          ),
        ]);

        if (!active) return;

        if (!conversionPayload?.report || !revenuePayload?.report) {
          throw new Error(
            'The API returned an unexpected report response.'
          );
        }

        setConversion(conversionPayload.report);
        setRevenue(revenuePayload.report);
        setRunStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setRunError(
          requestError?.message ||
            'We could not load the reporting-period performance. Please try again.'
        );
        setRunStatus('error');
      }
    }

    run();

    return () => {
      active = false;
      controller.abort();
    };
  }, [applied, reloadKey, router]);

  const submit = (event) => {
    event.preventDefault();
    if (!draft) return;

    const errors = {};

    if (!RANGE_OPTIONS.some((option) => option.value === draft.relativeRange)) {
      errors.relativeRange = 'Choose a reporting period';
    }

    const timezone = String(draft.timezone || '').trim();
    if (!timezone) {
      errors.timezone = 'Enter an IANA time zone';
    } else {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format();
      } catch (error) {
        errors.timezone = 'Enter a valid IANA time zone, for example Africa/Harare';
      }
    }

    if (!CURRENCY_OPTIONS.some((option) => option.value === draft.currency)) {
      errors.currency = 'Choose a supported currency';
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setApplied({
      relativeRange: draft.relativeRange,
      timezone,
      currency: draft.currency,
    });
  };

  const resetDefaults = () => {
    if (!serverDefaults) return;
    setDraft({ ...serverDefaults });
    setFormErrors({});
    setApplied({ ...serverDefaults });
  };

  if (catalogueStatus === 'loading') {
    return (
      <section
        className="admin-panel p-5 sm:p-6"
        aria-label="Period performance"
        role="status"
        aria-live="polite"
      >
        <p className="sr-only">Loading report definitions…</p>
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-4 h-3 w-full" />
        <Skeleton className="mt-5 h-28 w-full" />
      </section>
    );
  }

  if (catalogueStatus === 'unavailable') {
    return null;
  }

  if (catalogueStatus === 'error') {
    return (
      <section className="admin-panel p-5 sm:p-6" aria-label="Period performance">
        <h2 className="text-lg font-semibold">Period performance</h2>
        <ErrorState
          className="mt-4"
          title="We could not load the report definitions."
          description={catalogueError}
          onRetry={() => setCatalogueKey((key) => key + 1)}
        />
      </section>
    );
  }

  const counts = conversion?.data?.counts || {};
  const rates = conversion?.data?.rates || {};
  const currencies = Array.isArray(revenue?.data?.currencies)
    ? revenue.data.currencies
    : [];
  const resolved = conversion?.parameters || revenue?.parameters || null;

  return (
    <section className="admin-panel p-5 sm:p-6" aria-label="Period performance">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Period performance</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
            Choose a reporting period for booking conversion and operating
            revenue. The all-time totals above still come from the legacy
            summary endpoint.
          </p>
        </div>
        <Link
          href="/reports"
          className="text-sm font-medium text-ink underline underline-offset-4"
        >
          All reports
        </Link>
      </div>

      {serverDefaults ? (
        <p className="mt-3 text-[12px] leading-[18px] text-ink-muted">
          Server defaults: {serverDefaults.relativeRange} ·{' '}
          {serverDefaults.timezone} · all currencies.
        </p>
      ) : null}

      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="overview-period-range"
            label="Reporting period"
            error={formErrors.relativeRange}
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={draft?.relativeRange || '30d'}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    relativeRange: event.target.value,
                  }))
                }
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              >
                {RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="overview-period-currency"
            label="Currency"
            error={formErrors.currency}
            hint="Applies to revenue; conversion counts stay combined."
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={draft?.currency || ''}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    currency: event.target.value,
                  }))
                }
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              >
                {CURRENCY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="overview-period-timezone"
            label="Time zone"
            error={formErrors.timezone}
            hint="IANA time zone, e.g. Africa/Harare."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                value={draft?.timezone || ''}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    timezone: event.target.value,
                  }))
                }
                className="admin-field"
                autoComplete="off"
                spellCheck={false}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" loading={runStatus === 'loading'}>
            Apply period
          </Button>
          <Button
            type="button"
            variant="soft"
            size="sm"
            onClick={resetDefaults}
            disabled={!serverDefaults}
          >
            Use server defaults
          </Button>
        </div>
      </form>

      {runStatus === 'loading' ? (
        <div role="status" aria-live="polite" className="mt-5">
          <p className="sr-only">Loading period performance…</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="rounded-2xl border border-line-soft p-4">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-7 w-16" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {runStatus === 'error' ? (
        <InlineMessage tone="error" className="mt-5">
          {runError}
        </InlineMessage>
      ) : null}

      {runStatus === 'ready' && conversion && revenue ? (
        <>
          {resolved ? (
            <p className="mt-5 rounded-xl bg-surface-muted px-4 py-3 text-[13px] leading-[18px] text-ink-soft">
              <span className="font-medium text-ink">
                Server-resolved period:
              </span>{' '}
              {formatPeriodBound(resolved.from)} →{' '}
              {formatPeriodBound(resolved.to)} · {resolved.timezone}
              {resolved.currency
                ? ` · ${resolved.currency}`
                : ' · all currencies'}
              {resolved.relativeRange ? ` · ${resolved.relativeRange}` : ''}
            </p>
          ) : null}

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <PeriodKpi
              href="/reports?report=analytics.conversion"
              label="Bookings created"
              value={counts.created}
              supporting="Created in the selected period"
            />
            <PeriodKpi
              href="/reports?report=analytics.conversion"
              label="Paid"
              value={counts.paid}
              supporting={`${percentage(rates.createdToPaid)} of created`}
            />
            <PeriodKpi
              href="/reports?report=analytics.conversion"
              label="Confirmed"
              value={counts.confirmed}
              supporting={`${percentage(rates.createdToConfirmed)} of created`}
            />
            <PeriodKpi
              href="/reports?report=analytics.conversion"
              label="Completed"
              value={counts.completed}
              supporting={`${percentage(rates.createdToCompleted)} of created`}
            />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Conversion rates</h3>
              <dl className="mt-3 space-y-2">
                <RateRow
                  label="Created → paid"
                  value={rates.createdToPaid}
                />
                <RateRow
                  label="Created → confirmed"
                  value={rates.createdToConfirmed}
                />
                <RateRow
                  label="Created → completed"
                  value={rates.createdToCompleted}
                />
                <RateRow
                  label="Paid → confirmed"
                  value={rates.paidToConfirmed}
                />
                <RateRow
                  label="Paid → completed"
                  value={rates.paidToCompleted}
                />
                <RateRow
                  label="Cancelled"
                  value={rates.cancellation}
                />
              </dl>
              <p className="mt-3 text-[12px] leading-[18px] text-ink-muted">
                {count(counts.cancelled)} cancelled in the selected period.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold">Operating revenue</h3>
              {currencies.length === 0 ? (
                <p className="mt-3 text-sm leading-[22px] text-ink-muted">
                  No ledger cash movements were recorded in this period.
                </p>
              ) : (
                <div className="mt-3 space-y-4">
                  {currencies.map((entry) => {
                    const totals = entry.totals || {};
                    return (
                      <div
                        key={entry.currency}
                        className="rounded-xl border border-line-soft p-4"
                      >
                        <h4 className="text-[13px] font-semibold text-ink">
                          {entry.currency}
                        </h4>
                        <dl className="mt-2 space-y-2">
                          {[
                            ['Gross', totals.grossMinor],
                            ['Refunds', totals.refundsMinor],
                            ['Adjustments in', totals.adjustmentsInMinor],
                            ['Adjustments out', totals.adjustmentsOutMinor],
                            ['Payouts', totals.payoutsMinor],
                            ['Revenue', totals.revenueMinor],
                            ['Net cash', totals.netCashMinor],
                          ].map(([label, amount]) => (
                            <div
                              key={label}
                              className="flex items-center justify-between gap-3 text-sm"
                            >
                              <dt className="text-ink-soft">{label}</dt>
                              <dd className="tabular-nums font-medium text-ink">
                                {formatMinorAmount(amount, entry.currency) || '—'}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-line-soft pt-4">
            <Link
              href="/reports?report=analytics.conversion"
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Open booking conversion report
            </Link>
            <Link
              href="/reports?report=analytics.revenue"
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Open revenue report
            </Link>
            <Link
              href="/reports?report=ledger.summary"
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Ledger summary
            </Link>
            <Link
              href="/reports#saved-views"
              className="text-sm font-medium text-ink underline underline-offset-4"
            >
              Saved views
            </Link>
          </div>
        </>
      ) : null}
    </section>
  );
}
