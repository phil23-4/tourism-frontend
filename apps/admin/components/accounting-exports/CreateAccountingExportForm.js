import { useState } from 'react';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  accountingExportErrorMessage,
  accountingExportFilterFields,
  accountingExportFormatLabel,
  accountingExportKindLabel,
  validateCreateAccountingExportInput,
} from '../../lib/accounting-exports';

const EMPTY_FILTERS = Object.freeze({
  from: '',
  to: '',
  currency: '',
  type: '',
  account: '',
  status: '',
});

function formatOptionsFor(exporters, kind) {
  const exporter = exporters.find((entry) => entry.kind === kind);
  return exporter && Array.isArray(exporter.formats)
    ? exporter.formats
    : [];
}

function initialState(exporters) {
  const first = exporters[0] || null;
  const formats = first ? formatOptionsFor(exporters, first.kind) : [];

  return {
    kind: first ? first.kind : '',
    format: formats[0] || '',
    ...EMPTY_FILTERS,
  };
}

function createIdempotencyKey() {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
  } catch (error) {
    // Fall back to the server-generated key below.
  }

  return '';
}

export default function CreateAccountingExportForm({
  exporters = [],
  onCreated,
  onUnauthorized,
}) {
  const [values, setValues] = useState(() => initialState(exporters));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (exporters.length === 0) return null;

  const fields = accountingExportFilterFields(values.kind);
  const formats = formatOptionsFor(exporters, values.kind);
  const selectedExporter = exporters.find(
    (exporter) => exporter.kind === values.kind
  );
  const hasActiveFilters = fields.some((field) => values[field.key]);

  const updateValue = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));

    if (errors[key] || errors.filters) {
      setErrors((current) => ({ ...current, [key]: '', filters: '' }));
    }
  };

  const handleKindChange = (event) => {
    const kind = event.target.value;
    const nextFormats = formatOptionsFor(exporters, kind);

    setValues((current) => ({
      ...EMPTY_FILTERS,
      kind,
      format: nextFormats.includes(current.format)
        ? current.format
        : nextFormats[0] || '',
    }));
    setErrors({});
    setFormError('');
  };

  const clearFilters = () => {
    setValues((current) => ({ ...current, ...EMPTY_FILTERS }));
    setErrors({});
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const filters = {};

    for (const field of fields) {
      const raw = values[field.key];

      if (typeof raw === 'string' && raw.trim() !== '') {
        filters[field.key] = raw.trim();
      }
    }

    const validation = validateCreateAccountingExportInput({
      kind: values.kind,
      format: values.format,
      filters,
    });

    if (!validation.valid) {
      setErrors(validation.errors || {});
      setFormError(
        accountingExportErrorMessage(
          validation.errorCode,
          'Check the highlighted fields and try again.'
        )
      );
      return;
    }

    setSubmitting(true);

    try {
      const idempotencyKey = createIdempotencyKey();
      const payload = await adminRequest('/api/admin/accounting/exports', {
        method: 'POST',
        body: validation.value,
        headers: idempotencyKey
          ? { 'Idempotency-Key': idempotencyKey }
          : {},
      });
      const exportJob = payload?.exportJob;

      if (
        !exportJob ||
        typeof exportJob !== 'object' ||
        typeof exportJob.id !== 'string' ||
        !exportJob.id
      ) {
        throw new Error(
          'The server returned an unexpected export response. Please try again.'
        );
      }

      setValues((current) => ({
        ...EMPTY_FILTERS,
        kind: current.kind,
        format: current.format,
      }));
      setErrors({});
      onCreated?.(exportJob);
    } catch (error) {
      if (error?.status === 401) {
        onUnauthorized?.();
        return;
      }

      setErrors(
        error?.errors && typeof error.errors === 'object' ? error.errors : {}
      );
      setFormError(
        accountingExportErrorMessage(
          error?.errorCode,
          error?.message ||
            'We could not start that export. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="accounting-export-create-heading"
    >
      <div>
        <h2
          id="accounting-export-create-heading"
          className="text-base font-semibold text-ink"
        >
          Create an accounting export
        </h2>
        <p className="mt-1 max-w-[720px] text-sm leading-[22px] text-ink-muted">
          Choose a dataset and optional filters. The export is queued and
          generated in the background; use Refresh to check when it can be
          downloaded.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-5">
        {formError ? (
          <InlineMessage tone="error">{formError}</InlineMessage>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <FormField
            id="accounting-export-kind"
            label="Export kind"
            error={errors.kind}
            hint={selectedExporter?.description || undefined}
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={values.kind}
                onChange={handleKindChange}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                className="admin-field"
              >
                {exporters.map((exporter) => (
                  <option key={exporter.kind} value={exporter.kind}>
                    {accountingExportKindLabel(exporter.kind)} (
                    {exporter.kind})
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="accounting-export-format"
            label="Format"
            error={errors.format}
            hint="CSV for spreadsheets, JSON Lines for one JSON object per line."
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={values.format}
                onChange={(event) =>
                  updateValue('format', event.target.value)
                }
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                className="admin-field"
              >
                {formats.map((format) => (
                  <option key={format} value={format}>
                    {accountingExportFormatLabel(format)}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          {fields.map((field) => {
            const error = errors[field.key] || '';
            const inputId = `accounting-export-filter-${field.key}`;

            if (field.type === 'date') {
              return (
                <FormField
                  key={field.key}
                  id={inputId}
                  label={field.label}
                  error={error}
                  hint={field.hint}
                >
                  {({ id, describedBy, invalid }) => (
                    <input
                      id={id}
                      type="date"
                      value={values[field.key] || ''}
                      onChange={(event) =>
                        updateValue(field.key, event.target.value)
                      }
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      className="admin-field"
                    />
                  )}
                </FormField>
              );
            }

            return (
              <FormField
                key={field.key}
                id={inputId}
                label={field.label}
                error={error}
              >
                {({ id, describedBy, invalid }) => (
                  <select
                    id={id}
                    value={values[field.key] || ''}
                    onChange={(event) =>
                      updateValue(field.key, event.target.value)
                    }
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    className="admin-field"
                  >
                    <option value="">
                      {field.anyLabel ||
                        `All ${field.label.toLowerCase()}`}
                    </option>
                    {(field.options || []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={submitting}>
            Create export
          </Button>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="secondary"
              onClick={clearFilters}
              disabled={submitting}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
