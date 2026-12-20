import { Badge } from '../ui';
import { reportLabel } from '../../lib/reports';

export default function ReportCatalogue({ reports = [], selectedKey, onSelect }) {
  return (
    <section aria-labelledby="report-catalogue-heading">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="report-catalogue-heading"
          className="text-lg font-semibold"
        >
          Report catalogue
        </h2>
        <p className="text-[13px] text-ink-muted">
          {reports.length} {reports.length === 1 ? 'report' : 'reports'}{' '}
          available to your role
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {reports.map((report) => {
          const selected = report.key === selectedKey;
          const label = report.label || reportLabel(report.key);

          return (
            <li key={report.key} className="min-w-0">
              <button
                type="button"
                aria-pressed={selected}
                data-report-key={report.key}
                onClick={() => onSelect?.(report.key)}
                className={`admin-panel flex h-full w-full flex-col p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 ${
                  selected
                    ? 'border-ink bg-paper-warm shadow-sm'
                    : 'hover:border-line-strong'
                }`}
              >
                <span className="flex w-full flex-wrap items-start justify-between gap-2">
                  <span className="text-base font-semibold leading-snug text-ink">
                    {label}
                  </span>
                  {selected ? (
                    <Badge tone="positive">Selected</Badge>
                  ) : null}
                </span>
                <span className="mt-1 block font-mono text-[12px] text-ink-muted">
                  {report.key}
                </span>
                {report.description ? (
                  <span className="mt-2 block text-[13px] leading-[20px] text-ink-soft">
                    {report.description}
                  </span>
                ) : null}
                <span className="mt-3 flex w-full flex-wrap items-center gap-2 pt-1 text-[12px] text-ink-muted">
                  <span className="rounded-full bg-surface-muted px-2 py-0.5 font-medium">
                    Version {report.version ?? 1}
                  </span>
                  {report.timezone ? (
                    <span>{report.timezone}</span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
