import {
  Badge,
  EmptyState,
  ErrorState,
  Skeleton,
} from '../ui';
import {
  accountingExportFormatLabel,
  accountingExportKindLabel,
} from '../../lib/accounting-exports';

function CatalogueSkeleton() {
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="rounded-2xl border border-line-soft bg-surface-raised p-4"
        >
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="mt-2 h-3 w-2/3" />
          <Skeleton className="mt-4 h-3 w-full" />
          <Skeleton className="mt-2 h-3 w-4/5" />
          <Skeleton className="mt-4 h-5 w-24" />
        </div>
      ))}
    </div>
  );
}

export default function ExporterCatalogue({
  exporters = [],
  loading = false,
  error = '',
  onRetry,
}) {
  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="accounting-exporter-catalogue-heading"
    >
      <div>
        <h2
          id="accounting-exporter-catalogue-heading"
          className="text-base font-semibold text-ink"
        >
          Exporter catalogue
        </h2>
        <p className="mt-1 max-w-[720px] text-sm leading-[22px] text-ink-muted">
          These are the accounting datasets available to export. Exports are
          generated asynchronously and stay downloadable until they expire.
        </p>
      </div>

      {error ? (
        <ErrorState
          className="mt-4"
          title="We could not load the exporter catalogue."
          description={error}
          onRetry={onRetry}
        />
      ) : null}

      {loading && exporters.length === 0 && !error ? (
        <CatalogueSkeleton />
      ) : null}

      {!loading && !error && exporters.length === 0 ? (
        <EmptyState
          variant="inline"
          className="mt-4"
          title="No accounting exporters are available."
          description="Your role does not currently grant access to an accounting exporter. Ask an administrator to review your permissions."
        />
      ) : null}

      {exporters.length > 0 ? (
        <ul className="mt-4 grid gap-4 lg:grid-cols-3">
          {exporters.map((exporter) => (
            <li
              key={exporter.kind}
              className="flex h-full flex-col rounded-2xl border border-line-soft bg-surface-raised p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">
                  {accountingExportKindLabel(exporter.kind)}
                </h3>
                <Badge tone="neutral">
                  Schema v{exporter.schemaVersion}
                </Badge>
              </div>
              <p className="mt-1 break-all font-mono text-[12px] leading-[18px] text-ink-muted">
                {exporter.kind}
              </p>
              <p className="mt-2 text-sm leading-[22px] text-ink-soft">
                {exporter.description || 'No description provided.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  Formats
                </span>
                {exporter.formats.length > 0 ? (
                  exporter.formats.map((format) => (
                    <Badge key={format} tone="neutral">
                      {accountingExportFormatLabel(format)}
                    </Badge>
                  ))
                ) : (
                  <span className="text-[13px] text-ink-muted">
                    None listed
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
