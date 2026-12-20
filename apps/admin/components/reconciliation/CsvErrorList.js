import {
  RECONCILIATION_CSV_TRUNCATED_NOTICE,
  normalizeCsvErrorDetails,
} from '../../lib/reconciliation';

export default function CsvErrorList({ details }) {
  const { errors, truncated } = normalizeCsvErrorDetails(details);

  if (errors.length === 0) return null;

  return (
    <div
      className="mt-4 rounded-2xl border border-danger-border bg-danger-panel p-4"
      role="group"
      aria-label="CSV row errors"
    >
      <p className="text-sm font-medium text-ink">CSV row errors</p>
      <p className="mt-1 text-[13px] leading-[18px] text-ink-soft">
        The API rejected the file. Fix these rows in your CSV and upload the
        file again.
      </p>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
          <caption className="sr-only">CSV row errors</caption>
          <thead>
            <tr className="border-b border-danger-border text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              <th scope="col" className="px-2 py-2 text-right">
                Row
              </th>
              <th scope="col" className="px-2 py-2">
                Column
              </th>
              <th scope="col" className="px-2 py-2">
                Code
              </th>
              <th scope="col" className="px-2 py-2">
                Message
              </th>
            </tr>
          </thead>
          <tbody>
            {errors.map((error, index) => (
              <tr
                key={`${error.row || 'file'}-${error.column || ''}-${error.code || ''}-${index}`}
                className="border-b border-danger-border/60 align-top last:border-b-0"
              >
                <td className="px-2 py-2 text-right tabular-nums text-ink-soft">
                  {error.row || 'File'}
                </td>
                <td className="px-2 py-2 font-mono text-[12px] text-ink-soft">
                  {error.column || '—'}
                </td>
                <td className="whitespace-nowrap px-2 py-2 font-mono text-[11px] text-ink-muted">
                  {error.code || '—'}
                </td>
                <td className="px-2 py-2 leading-[20px] text-ink">
                  {error.message}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {truncated ? (
        <p className="mt-3 text-[13px] leading-[18px] text-ink-soft">
          {RECONCILIATION_CSV_TRUNCATED_NOTICE}
        </p>
      ) : null}
    </div>
  );
}
