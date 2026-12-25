import { useState } from 'react';
import { useRouter } from 'next/router';
import {
  Badge,
  Button,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  INTEGRITY_CURRENCIES,
  buildIntegrityQuery,
  formatIntegrityIssueValue,
  integrityCheckLabel,
  validateIntegrityQuery,
} from '../../lib/accounting-integrity';

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function ReportSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mt-5 space-y-3">
      <p className="sr-only">Running financial-integrity checks…</p>
      <Skeleton className="h-5 w-72 max-w-full" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <Skeleton key={index} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

function IssueList({ check }) {
  if (!Array.isArray(check.issues) || check.issues.length === 0) return null;

  return (
    <ul className="mt-3 space-y-2">
      {check.issues.map((issue, index) => (
        <li
          key={`${issue?.code || 'issue'}-${issue?.resourceId || index}`}
          className="rounded-xl border border-line-soft bg-white p-3 text-[13px] leading-[19px] text-ink-soft"
        >
          <p className="break-words font-medium text-ink">
            {issue?.code || 'issue'}
            {issue?.reason ? ` · ${issue.reason}` : ''}
          </p>
          {issue?.reference || issue?.resourceType || issue?.resourceId ? (
            <p className="mt-1 break-all text-ink-muted">
              {issue?.resourceType || 'record'}
              {issue?.resourceId ? ` ${issue.resourceId}` : ''}
              {issue?.reference ? ` · ${issue.reference}` : ''}
            </p>
          ) : null}
          {issue?.expected !== undefined || issue?.actual !== undefined ? (
            <p className="mt-1 break-words">
              Expected: {formatIntegrityIssueValue(issue.expected)} · Actual:{' '}
              {formatIntegrityIssueValue(issue.actual)}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export default function AccountingIntegrityReport() {
  const router = useRouter();
  const [currency, setCurrency] = useState('');
  const [report, setReport] = useState(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const runChecks = async () => {
    if (status === 'loading') return;

    const validation = validateIntegrityQuery({ currency });

    if (!validation.valid) return;

    setStatus('loading');
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/accounting/integrity${buildIntegrityQuery(
          validation.value
        )}`
      );

      if (!payload?.report) {
        throw new Error('The API returned an unexpected integrity report.');
      }

      setReport(payload.report);
      setStatus('ready');
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setError(
        requestError?.message ||
          'We could not run the financial-integrity report. Please try again.'
      );
      setStatus('error');
    }
  };

  const checks = report?.checks
    ? Object.entries(report.checks)
    : [];

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="accounting-integrity-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2
            id="accounting-integrity-heading"
            className="text-base font-semibold text-ink"
          >
            Financial integrity
          </h2>
          <p className="mt-1 max-w-[720px] text-sm leading-[22px] text-ink-muted">
            Run the API&apos;s read-only checks over payments, bookings, gift
            cards, invoices, ledger keys and payout availability. Each run
            recalculates from the underlying records.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={runChecks}
        >
          Run checks
        </Button>
      </div>

      <div className="mt-4 max-w-xs">
        <label
          htmlFor="accounting-integrity-currency"
          className="admin-label"
        >
          Currency
        </label>
        <select
          id="accounting-integrity-currency"
          className="admin-field"
          value={currency}
          disabled={status === 'loading'}
          onChange={(event) => {
            setCurrency(event.target.value);
            setReport(null);
            setError('');
            setStatus('idle');
          }}
        >
          {INTEGRITY_CURRENCIES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {status === 'loading' && !report ? <ReportSkeleton /> : null}

      {status === 'idle' ? (
        <p className="mt-5 text-sm leading-[22px] text-ink-muted">
          Run the checks when you are ready. The report is recalculated from
          current financial records on every run.
        </p>
      ) : null}

      {status === 'error' ? (
        <ErrorState
          className="mt-4"
          title="We could not run the financial-integrity checks."
          description={error}
          onRetry={runChecks}
        />
      ) : null}

      {report && status !== 'error' ? (
        <div className="mt-5" aria-live="polite">
          {report.ok ? (
            <InlineMessage tone="success">
              No issues found across {report.summary?.checksRun ?? checks.length}{' '}
              checks and {report.summary?.checked ?? 0} records.
            </InlineMessage>
          ) : (
            <InlineMessage tone="error">
              Found {report.summary?.issueCount ?? 0} issue
              {report.summary?.issueCount === 1 ? '' : 's'} in{' '}
              {report.summary?.failedChecks ?? 0} of{' '}
              {report.summary?.checksRun ?? checks.length} checks. Review the
              samples below before making any financial corrections.
            </InlineMessage>
          )}

          <p className="mt-2 text-[12px] leading-[18px] text-ink-muted">
            {report.currency
              ? `Filtered to ${report.currency}. `
              : 'All currencies. '}
            {report.generatedAt
              ? `Generated ${formatDateTime(report.generatedAt)}.`
              : ''}
          </p>

          <ul className="mt-4 grid gap-4 lg:grid-cols-2">
            {checks.map(([key, check]) => (
              <li
                key={key}
                className="rounded-2xl border border-line-soft bg-surface-raised p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    {integrityCheckLabel(key)}
                  </h3>
                  <Badge tone={check.ok ? 'positive' : 'danger'}>
                    {check.ok ? 'Passed' : `${check.issueCount} issues`}
                  </Badge>
                </div>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  {check.checked} record{check.checked === 1 ? '' : 's'} checked
                  {check.issueCount
                    ? ` · ${check.issueCount} issue${
                        check.issueCount === 1 ? '' : 's'
                      } found`
                    : ''}
                </p>
                <IssueList check={check} />
                {key === 'payoutAvailability' &&
                Array.isArray(check.breakdown) &&
                check.breakdown.length > 0 ? (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[13px] font-medium text-ink">
                      Availability breakdown
                    </summary>
                    <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-3 text-[11px] leading-[17px] text-ink-soft">
                      {JSON.stringify(check.breakdown, null, 2)}
                    </pre>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
