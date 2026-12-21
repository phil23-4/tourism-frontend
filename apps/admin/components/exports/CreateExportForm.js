import { useState } from 'react';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  exportErrorMessage,
  exportFilterFields,
  exportFormatLabel,
  exportKindLabel,
  validateCreateExportInput,
} from '../../lib/exports';

function createIdempotencyKey() {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
  } catch (error) {
    // Let the server generate a key when the browser cannot.
  }
  return '';
}

export default function CreateExportForm({
  exporters = [],
  onCreated,
  onUnauthorized,
}) {
  const first = exporters[0] || null;
  const [kind, setKind] = useState(first?.kind || '');
  const [format, setFormat] = useState(first?.formats?.[0] || 'csv');
  const [filters, setFilters] = useState({});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (exporters.length === 0) return null;

  const selectedExporter = exporters.find((entry) => entry.kind === kind);
  const formats =
    selectedExporter?.formats?.length
      ? selectedExporter.formats
      : ['csv'];
  const fields = exportFilterFields(kind);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    if (errors[key] || errors.filters) {
      setErrors((current) => ({ ...current, [key]: undefined, filters: undefined }));
    }
    setFormError('');
  };

  const handleKindChange = (event) => {
    const nextKind = event.target.value;
    const nextExporter = exporters.find((entry) => entry.kind === nextKind);
    const nextFormats = nextExporter?.formats?.length
      ? nextExporter.formats
      : ['csv'];
    setKind(nextKind);
    setFormat(nextFormats.includes(format) ? format : nextFormats[0] || 'csv');
    setFilters({});
    setErrors({});
    setFormError('');
  };

  const clearFilters = () => {
    setFilters({});
    setErrors({});
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setFormError('');
    const validation = validateCreateExportInput({ kind, format, filters });

    if (!validation.valid) {
      setErrors(validation.errors || {});
      setFormError(
        exportErrorMessage(
          validation.errorCode,
          'Check the highlighted fields and try again.'
        )
      );
      return;
    }

    setSubmitting(true);

    try {
      const idempotencyKey = createIdempotencyKey();
      const payload = await adminRequest('/api/admin/exports', {
        method: 'POST',
        body: validation.value,
        headers: idempotencyKey
          ? { 'Idempotency-Key': idempotencyKey }
          : {},
      });
      const exportJob = payload?.exportJob;

      if (!exportJob || typeof exportJob.id !== 'string' || !exportJob.id) {
        throw new Error(
          'The server returned an unexpected export response. Please try again.'
        );
      }

      setFilters({});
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
        exportErrorMessage(
          error?.errorCode,
          error?.message || 'We could not start that export. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="export-create-heading"
    >
      <div>
        <h2
          id="export-create-heading"
          className="text-base font-semibold text-ink"
        >
          Create an export
        </h2>
        <p className="mt-1 max-w-[720px] text-sm leading-[22px] text-ink-muted">
          Choose a dataset and optional filters. The export is queued and
          generated in the background; open its details after it completes to
          download the file.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-5">
        {formError ? (
          <InlineMessage tone="error">{formError}</InlineMessage>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <FormField
            id="export-kind"
            label="Export kind"
            error={errors.kind}
            hint={selectedExporter?.description || undefined}
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={kind}
                onChange={handleKindChange}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                className="admin-field"
              >
                {exporters.map((exporter) => (
                  <option key={exporter.kind} value={exporter.kind}>
                    {exportKindLabel(exporter.kind)} ({exporter.kind})
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <FormField
            id="export-format"
            label="Format"
            error={errors.format}
            hint="CSV for spreadsheets, JSON Lines for one JSON object per line."
          >
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                value={format}
                onChange={(event) => setFormat(event.target.value)}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                className="admin-field"
              >
                {formats.map((option) => (
                  <option key={option} value={option}>
                    {exportFormatLabel(option)}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          {fields.map((entry) => {
            const error = errors[entry.key] || '';
            const inputId = `export-filter-${entry.key}`;

            if (entry.type === 'date') {
              return (
                <FormField
                  key={entry.key}
                  id={inputId}
                  label={entry.label}
                  error={error}
                  hint={entry.hint}
                >
                  {({ id, describedBy, invalid }) => (
                    <input
                      id={id}
                      type="date"
                      value={filters[entry.key] || ''}
                      onChange={(event) =>
                        updateFilter(entry.key, event.target.value)
                      }
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      className="admin-field"
                    />
                  )}
                </FormField>
              );
            }

            if (entry.type === 'select') {
              return (
                <FormField
                  key={entry.key}
                  id={inputId}
                  label={entry.label}
                  error={error}
                  hint={entry.hint}
                >
                  {({ id, describedBy, invalid }) => (
                    <select
                      id={id}
                      value={filters[entry.key] || ''}
                      onChange={(event) =>
                        updateFilter(entry.key, event.target.value)
                      }
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      className="admin-field"
                    >
                      <option value="">
                        {entry.anyLabel || `All ${entry.label.toLowerCase()}`}
                      </option>
                      {(entry.options || []).map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>
              );
            }

            return (
              <FormField
                key={entry.key}
                id={inputId}
                label={entry.label}
                error={error}
                hint={entry.hint}
              >
                {({ id, describedBy, invalid }) => (
                  <input
                    id={id}
                    type="text"
                    value={filters[entry.key] || ''}
                    maxLength={entry.maxLength || undefined}
                    onChange={(event) =>
                      updateFilter(entry.key, event.target.value)
                    }
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    className={`admin-field ${
                      entry.type === 'objectId' ? 'font-mono' : ''
                    }`}
                  />
                )}
              </FormField>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={submitting}>
            Create export
          </Button>
          {Object.values(filters).some(
            (value) => typeof value === 'string' && value.trim()
          ) ? (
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
