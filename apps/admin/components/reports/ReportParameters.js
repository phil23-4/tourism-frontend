import { Button, FormField, InlineMessage } from '../ui';
import {
  CURRENCY_FILTER_LABELS,
  GRANULARITY_LABELS,
  RELATIVE_RANGES,
  RELATIVE_RANGE_LABELS,
  REPORT_CURRENCIES,
  REPORT_GRANULARITIES,
  defaultReportControls,
  describeReportDefaults,
  reportCapabilities,
  reportLabel,
} from '../../lib/reports';

const TIMEZONE_SUGGESTIONS = [
  'Africa/Harare',
  'Africa/Johannesburg',
  'UTC',
  'Europe/London',
  'America/New_York',
];

export default function ReportParameters({
  report,
  controls,
  onChange,
  onRun,
  onReset,
  running = false,
  error = '',
}) {
  if (!report || !controls) return null;

  const capabilities = reportCapabilities(report.key);
  const defaults = describeReportDefaults(report);
  const update = (patch) => onChange?.({ ...controls, ...patch });

  const switchMode = (mode) => {
    if (mode === controls.mode) return;

    if (mode === 'absolute') {
      update({ mode: 'absolute', relativeRange: '' });
    } else {
      update({
        mode: 'relative',
        from: '',
        to: '',
        relativeRange:
          controls.relativeRange || defaultReportControls(report).relativeRange,
      });
    }
  };

  const relativeMode = controls.mode !== 'absolute';

  return (
    <form
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="report-parameters-heading"
      onSubmit={(event) => {
        event.preventDefault();
        if (!running) onRun?.();
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">
            Report parameters · version {report.version ?? 1}
          </p>
          <h2
            id="report-parameters-heading"
            className="mt-1 text-xl font-semibold"
          >
            {report.label || reportLabel(report.key)}
          </h2>
        </div>
        <p className="max-w-md text-[13px] leading-[20px] text-ink-muted">
          {report.description}
        </p>
      </div>

      <p className="mt-3 text-[13px] leading-[20px] text-ink-muted">
        <span className="font-medium text-ink-soft">Server defaults:</span>{' '}
        {defaults || '—'}
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <fieldset className="md:col-span-2">
          <legend className="admin-label">Date range</legend>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
              <input
                id="report-date-mode-relative"
                type="radio"
                name="report-date-mode"
                value="relative"
                checked={relativeMode}
                onChange={() => switchMode('relative')}
                className="h-4 w-4 shrink-0 border-field text-ink focus:ring-2 focus:ring-ink/20"
              />
              Relative range
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
              <input
                id="report-date-mode-absolute"
                type="radio"
                name="report-date-mode"
                value="absolute"
                checked={!relativeMode}
                onChange={() => switchMode('absolute')}
                className="h-4 w-4 shrink-0 border-field text-ink focus:ring-2 focus:ring-ink/20"
              />
              Custom dates
            </label>
          </div>

          {relativeMode ? (
            <div className="mt-3">
              <FormField
                id="report-relative-range"
                label="Relative range"
                hint="The API resolves this range when the report runs."
              >
                {({ id, describedBy, invalid }) => (
                  <select
                    id={id}
                    className="admin-field"
                    value={controls.relativeRange || ''}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    onChange={(event) =>
                      update({ relativeRange: event.target.value })
                    }
                  >
                    <option value="" disabled>
                      Choose a range
                    </option>
                    {RELATIVE_RANGES.map((range) => (
                      <option key={range} value={range}>
                        {RELATIVE_RANGE_LABELS[range] || range}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            </div>
          ) : (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <FormField
                id="report-date-from"
                label="From date"
                hint="Use YYYY-MM-DD."
              >
                {({ id, describedBy, invalid }) => (
                  <input
                    id={id}
                    type="date"
                    className="admin-field"
                    value={controls.from || ''}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    onChange={(event) => update({ from: event.target.value })}
                  />
                )}
              </FormField>
              <FormField
                id="report-date-to"
                label="To date"
                hint="Must be after the from date."
              >
                {({ id, describedBy, invalid }) => (
                  <input
                    id={id}
                    type="date"
                    className="admin-field"
                    value={controls.to || ''}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    onChange={(event) => update({ to: event.target.value })}
                  />
                )}
              </FormField>
            </div>
          )}
        </fieldset>

        <FormField
          id="report-timezone"
          label="Time zone"
          hint="IANA time zone, for example Africa/Harare."
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              className="admin-field"
              value={controls.timezone || ''}
              list="report-timezone-options"
              autoComplete="off"
              spellCheck={false}
              maxLength={100}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              onChange={(event) => update({ timezone: event.target.value })}
            />
          )}
        </FormField>

        {capabilities.currency ? (
          <FormField id="report-currency" label="Currency">
            {({ id, describedBy }) => (
              <select
                id={id}
                className="admin-field"
                value={controls.currency || ''}
                aria-describedby={describedBy}
                onChange={(event) =>
                  update({ currency: event.target.value })
                }
              >
                <option value="">
                  {CURRENCY_FILTER_LABELS['']}
                </option>
                {REPORT_CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {CURRENCY_FILTER_LABELS[currency] || currency}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        ) : null}

        {capabilities.granularity ? (
          <FormField
            id="report-granularity"
            label="Granularity"
            hint="Group ledger periods by day, week or month."
          >
            {({ id, describedBy }) => (
              <select
                id={id}
                className="admin-field"
                value={controls.granularity || 'day'}
                aria-describedby={describedBy}
                onChange={(event) =>
                  update({ granularity: event.target.value })
                }
              >
                {REPORT_GRANULARITIES.map((granularity) => (
                  <option key={granularity} value={granularity}>
                    {GRANULARITY_LABELS[granularity] || granularity}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        ) : null}

        {capabilities.limit ? (
          <FormField
            id="report-limit"
            label="Result limit"
            hint={`Between ${capabilities.limit.min} and ${capabilities.limit.max}. Defaults to ${capabilities.limit.default}.`}
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="number"
                className="admin-field"
                min={capabilities.limit.min}
                max={capabilities.limit.max}
                step={1}
                inputMode="numeric"
                value={controls.limit ?? ''}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                onChange={(event) => update({ limit: event.target.value })}
              />
            )}
          </FormField>
        ) : null}
      </div>

      <datalist id="report-timezone-options">
        {TIMEZONE_SUGGESTIONS.map((timezone) => (
          <option key={timezone} value={timezone} />
        ))}
      </datalist>

      {error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button type="submit" loading={running}>
          Run report
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onReset}
          disabled={running}
        >
          Reset to defaults
        </Button>
      </div>
    </form>
  );
}
