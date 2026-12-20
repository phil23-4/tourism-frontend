import { useRef, useState } from 'react';
import {
  Button,
  FormField,
  InlineMessage,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  RECONCILIATION_CSV_MAX_BYTES,
  RECONCILIATION_CSV_REQUIRED_COLUMNS,
  RECONCILIATION_CSV_TEMPLATE,
  RECONCILIATION_JSON_EXAMPLE,
  RECONCILIATION_PROVIDERS,
  RECONCILIATION_PROVIDER_LABELS,
  generateIdempotencyKey,
  normalizeCsvErrorDetails,
  normalizeSettlementReport,
  parseReconciliationImportJson,
  reconciliationErrorMessage,
  shouldRetainIdempotencyKey,
  validateReconciliationCsvMetadata,
} from '../../lib/reconciliation';
import CsvErrorList from './CsvErrorList';

const EMPTY_CSV_DETAILS = { errors: [], truncated: false };
const UNEXPECTED_REPORT =
  'The API returned an unexpected settlement report response. Please try again.';

function pickFieldErrors(error, fields) {
  const source = error?.errors;
  const result = {};

  if (!source || typeof source !== 'object') return result;

  for (const field of fields) {
    if (typeof source[field] === 'string' && source[field].trim()) {
      result[field] = source[field];
    }
  }

  return result;
}

function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}

export default function ImportsSection({
  canManage = false,
  onUnauthorized,
  onReportImported,
}) {
  const [jsonText, setJsonText] = useState('');
  const [jsonErrors, setJsonErrors] = useState({});
  const [jsonError, setJsonError] = useState('');
  const [jsonSuccess, setJsonSuccess] = useState('');
  const [jsonPending, setJsonPending] = useState(false);
  const jsonKeyRef = useRef('');

  const [csvProvider, setCsvProvider] = useState('stripe');
  const [csvPeriodStart, setCsvPeriodStart] = useState('');
  const [csvPeriodEnd, setCsvPeriodEnd] = useState('');
  const [csvSource, setCsvSource] = useState('');
  const [csvFile, setCsvFile] = useState(null);
  const [csvErrors, setCsvErrors] = useState({});
  const [csvFormError, setCsvFormError] = useState('');
  const [csvDetails, setCsvDetails] = useState(EMPTY_CSV_DETAILS);
  const [csvSuccess, setCsvSuccess] = useState('');
  const [csvPending, setCsvPending] = useState(false);
  const csvKeyRef = useRef('');
  const csvFileRef = useRef(null);

  const resetJsonFeedback = () => {
    jsonKeyRef.current = '';
    if (jsonError) setJsonError('');
    if (jsonSuccess) setJsonSuccess('');
  };

  const resetCsvFeedback = () => {
    csvKeyRef.current = '';
    if (csvFormError) setCsvFormError('');
    if (csvSuccess) setCsvSuccess('');
    if (csvDetails.errors.length > 0) setCsvDetails(EMPTY_CSV_DETAILS);
  };

  const clearCsvFieldError = (field) => {
    if (!csvErrors[field]) return;
    setCsvErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleJsonSubmit = async (event) => {
    event.preventDefault();
    if (jsonPending) return;

    setJsonError('');
    setJsonSuccess('');

    const validation = parseReconciliationImportJson(jsonText);
    setJsonErrors(validation.errors);

    if (!validation.valid) return;

    setJsonPending(true);

    let key = jsonKeyRef.current;

    if (!key) {
      key = generateIdempotencyKey();
      jsonKeyRef.current = key;
    }

    try {
      const payload = await adminRequest('/api/admin/reconciliation/imports', {
        method: 'POST',
        body: validation.value,
        headers: { 'Idempotency-Key': key },
      });

      if (!payload?.report) throw new Error(UNEXPECTED_REPORT);

      const report = normalizeSettlementReport(payload.report);

      if (!report.id) throw new Error(UNEXPECTED_REPORT);

      jsonKeyRef.current = '';
      setJsonText('');
      setJsonErrors({});
      setJsonSuccess(
        `Report ${report.reportKey || report.id} imported (${report.rowCount} rows).`
      );
      onReportImported?.(report, 'json');
    } catch (requestError) {
      if (requestError?.status === 401) {
        onUnauthorized?.();
        return;
      }

      if (!shouldRetainIdempotencyKey(requestError)) {
        jsonKeyRef.current = '';
      }

      const fieldErrors = pickFieldErrors(requestError, [
        'provider',
        'periodStart',
        'periodEnd',
        'source',
        'metadata',
        'entries',
        'json',
      ]);

      if (hasErrors(fieldErrors)) {
        setJsonErrors(fieldErrors);
      } else {
        setJsonError(
          reconciliationErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not import that settlement report. Please try again.'
          )
        );
      }
    } finally {
      setJsonPending(false);
    }
  };

  const handleCsvSubmit = async (event) => {
    event.preventDefault();
    if (csvPending) return;

    setCsvFormError('');
    setCsvSuccess('');
    setCsvDetails(EMPTY_CSV_DETAILS);

    const validation = validateReconciliationCsvMetadata({
      provider: csvProvider,
      periodStart: csvPeriodStart,
      periodEnd: csvPeriodEnd,
      source: csvSource,
    });
    const nextErrors = { ...validation.errors };

    if (!csvFile) {
      nextErrors.file = 'Choose a CSV file to upload';
    } else if (
      Number.isFinite(Number(csvFile.size)) &&
      Number(csvFile.size) > RECONCILIATION_CSV_MAX_BYTES
    ) {
      nextErrors.file = 'Choose a CSV file no larger than 2 MB';
    }

    setCsvErrors(nextErrors);

    if (hasErrors(nextErrors)) return;

    setCsvPending(true);

    let key = csvKeyRef.current;

    if (!key) {
      key = generateIdempotencyKey();
      csvKeyRef.current = key;
    }

    const formData = new FormData();

    formData.append('file', csvFile, csvFile.name || 'reconciliation.csv');
    formData.append('provider', validation.value.provider);
    formData.append('periodStart', validation.value.periodStart);
    formData.append('periodEnd', validation.value.periodEnd);

    if (validation.value.source) {
      formData.append('source', validation.value.source);
    }

    try {
      const payload = await adminRequest(
        '/api/admin/reconciliation/imports/csv',
        {
          method: 'POST',
          body: formData,
          headers: { 'Idempotency-Key': key },
        }
      );

      if (!payload?.report) throw new Error(UNEXPECTED_REPORT);

      const report = normalizeSettlementReport(payload.report);

      if (!report.id) throw new Error(UNEXPECTED_REPORT);

      csvKeyRef.current = '';
      setCsvErrors({});
      setCsvFile(null);

      if (csvFileRef.current) csvFileRef.current.value = '';
      setCsvSuccess(
        `Report ${report.reportKey || report.id} imported (${report.rowCount} rows).`
      );
      onReportImported?.(report, 'csv');
    } catch (requestError) {
      if (requestError?.status === 401) {
        onUnauthorized?.();
        return;
      }

      if (!shouldRetainIdempotencyKey(requestError)) {
        csvKeyRef.current = '';
      }

      const fieldErrors = pickFieldErrors(requestError, [
        'provider',
        'periodStart',
        'periodEnd',
        'source',
        'file',
      ]);

      setCsvErrors(fieldErrors);

      if (requestError?.errorCode === 'RECONCILIATION_CSV_INVALID') {
        setCsvDetails(normalizeCsvErrorDetails(requestError.details));
        setCsvFormError(
          reconciliationErrorMessage(requestError.errorCode)
        );
      } else if (!hasErrors(fieldErrors)) {
        setCsvFormError(
          reconciliationErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not import that CSV settlement report. Please try again.'
          )
        );
      }
    } finally {
      setCsvPending(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="reconciliation-imports-heading"
    >
      <div>
        <p className="admin-eyebrow">New settlement data</p>
        <h2
          id="reconciliation-imports-heading"
          className="mt-1 text-lg font-semibold"
        >
          Import settlement reports
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          Import a provider settlement report as JSON or CSV. Imports are
          idempotent per submit; an identical report already imported returns a
          duplicate conflict.
        </p>
      </div>

      {!canManage ? (
        <InlineMessage tone="info" className="mt-4">
          Your account can view reconciliation, but importing settlement
          reports and resolving exceptions needs the reconciliation.manage
          permission.
        </InlineMessage>
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <div className="rounded-2xl border border-line-soft bg-paper-warm p-4 sm:p-5">
            <h3 className="text-base font-semibold text-ink">JSON import</h3>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Paste one JSON object. Each import needs 1–5000 entries; each
              entry needs providerTransactionId, type, amountMinor, currency,
              status and occurredAt. feeMinor and reference are optional.
            </p>

            <details className="mt-3 rounded-xl border border-line-soft bg-paper p-3">
              <summary className="cursor-pointer text-[13px] font-medium text-ink">
                Example JSON payload
              </summary>
              <pre className="mt-3 overflow-x-auto text-[11px] leading-[16px] text-ink-soft">
                {JSON.stringify(RECONCILIATION_JSON_EXAMPLE, null, 2)}
              </pre>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => {
                  setJsonText(
                    JSON.stringify(RECONCILIATION_JSON_EXAMPLE, null, 2)
                  );
                  setJsonErrors({});
                  resetJsonFeedback();
                }}
              >
                Use example
              </Button>
            </details>

            <form onSubmit={handleJsonSubmit} noValidate className="mt-4">
              <FormField
                id="reconciliation-json"
                label="Settlement JSON"
                required
                error={Object.values(jsonErrors)[0] || ''}
                hint="Validated locally before the import request is sent. Times must be ISO 8601."
              >
                {({ id, describedBy, invalid }) => (
                  <textarea
                    id={id}
                    rows={14}
                    value={jsonText}
                    spellCheck={false}
                    autoComplete="off"
                    onChange={(event) => {
                      setJsonText(event.target.value);
                      if (hasErrors(jsonErrors)) setJsonErrors({});
                      resetJsonFeedback();
                    }}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    placeholder="Paste a settlement report JSON object here"
                    className="admin-field font-mono text-[12px]"
                  />
                )}
              </FormField>

              {Object.keys(jsonErrors).length > 1 ? (
                <InlineMessage tone="error" className="mt-3">
                  <ul className="list-disc space-y-1 pl-5">
                    {Object.entries(jsonErrors).map(([field, message]) => (
                      <li key={field}>{message}</li>
                    ))}
                  </ul>
                </InlineMessage>
              ) : null}

              {jsonError ? (
                <InlineMessage tone="error" className="mt-3">
                  {jsonError}
                </InlineMessage>
              ) : null}

              {jsonSuccess ? (
                <InlineMessage tone="success" className="mt-3">
                  {jsonSuccess}
                </InlineMessage>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button type="submit" loading={jsonPending}>
                  Import JSON report
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setJsonText('');
                    setJsonErrors({});
                    resetJsonFeedback();
                  }}
                  disabled={!jsonText}
                >
                  Clear
                </Button>
              </div>
            </form>
          </div>

          <div className="rounded-2xl border border-line-soft bg-paper-warm p-4 sm:p-5">
            <h3 className="text-base font-semibold text-ink">CSV import</h3>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Upload a UTF-8 CSV of up to 2 MB and 5000 data rows. Required
              columns: {RECONCILIATION_CSV_REQUIRED_COLUMNS.join(', ')}.
              Optional: feeMinor, reference.
            </p>

            <details className="mt-3 rounded-xl border border-line-soft bg-paper p-3">
              <summary className="cursor-pointer text-[13px] font-medium text-ink">
                CSV header and sample row
              </summary>
              <pre className="mt-3 overflow-x-auto text-[11px] leading-[16px] text-ink-soft">
                {RECONCILIATION_CSV_TEMPLATE}
              </pre>
            </details>

            <form onSubmit={handleCsvSubmit} noValidate className="mt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="reconciliation-csv-provider"
                  label="Provider"
                  required
                  error={csvErrors.provider}
                >
                  {({ id, describedBy, invalid }) => (
                    <select
                      id={id}
                      value={csvProvider}
                      onChange={(event) => {
                        setCsvProvider(event.target.value);
                        clearCsvFieldError('provider');
                        resetCsvFeedback();
                      }}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      className="admin-field"
                    >
                      {RECONCILIATION_PROVIDERS.map((provider) => (
                        <option key={provider} value={provider}>
                          {RECONCILIATION_PROVIDER_LABELS[provider]}
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>

                <FormField
                  id="reconciliation-csv-source"
                  label="Source"
                  optional
                  error={csvErrors.source}
                  hint="For example stripe-dashboard-export."
                >
                  {({ id, describedBy, invalid }) => (
                    <input
                      id={id}
                      type="text"
                      value={csvSource}
                      maxLength={254}
                      onChange={(event) => {
                        setCsvSource(event.target.value);
                        clearCsvFieldError('source');
                        resetCsvFeedback();
                      }}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      placeholder="csv-upload"
                      className="admin-field"
                    />
                  )}
                </FormField>

                <FormField
                  id="reconciliation-csv-period-start"
                  label="Period start"
                  required
                  error={csvErrors.periodStart}
                  hint="Converted to an ISO timestamp."
                >
                  {({ id, describedBy, invalid }) => (
                    <input
                      id={id}
                      type="datetime-local"
                      step="1"
                      value={csvPeriodStart}
                      onChange={(event) => {
                        setCsvPeriodStart(event.target.value);
                        clearCsvFieldError('periodStart');
                        resetCsvFeedback();
                      }}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      className="admin-field"
                    />
                  )}
                </FormField>

                <FormField
                  id="reconciliation-csv-period-end"
                  label="Period end"
                  required
                  error={csvErrors.periodEnd}
                  hint="Must be after the period start."
                >
                  {({ id, describedBy, invalid }) => (
                    <input
                      id={id}
                      type="datetime-local"
                      step="1"
                      value={csvPeriodEnd}
                      onChange={(event) => {
                        setCsvPeriodEnd(event.target.value);
                        clearCsvFieldError('periodEnd');
                        resetCsvFeedback();
                      }}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      className="admin-field"
                    />
                  )}
                </FormField>
              </div>

              <FormField
                id="reconciliation-csv-file"
                label="CSV file"
                required
                error={csvErrors.file}
                hint="One text/csv file. Row validation errors are returned per row."
                className="mt-4"
              >
                {({ id, describedBy, invalid }) => (
                  <input
                    id={id}
                    ref={csvFileRef}
                    type="file"
                    accept=".csv,text/csv,text/plain,application/vnd.ms-excel"
                    onChange={(event) => {
                      setCsvFile(event.target.files?.[0] || null);
                      clearCsvFieldError('file');
                      resetCsvFeedback();
                    }}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    className="admin-field"
                  />
                )}
              </FormField>

              {csvFormError ? (
                <InlineMessage tone="error" className="mt-3">
                  {csvFormError}
                </InlineMessage>
              ) : null}

              <CsvErrorList details={csvDetails} />

              {csvSuccess ? (
                <InlineMessage tone="success" className="mt-3">
                  {csvSuccess}
                </InlineMessage>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button type="submit" loading={csvPending}>
                  Import CSV report
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setCsvFile(null);
                    setCsvErrors({});
                    resetCsvFeedback();
                    if (csvFileRef.current) csvFileRef.current.value = '';
                  }}
                  disabled={!csvFile}
                >
                  Clear file
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
