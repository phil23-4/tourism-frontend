// Client-safe helpers for the admin job-health views.

export const JOB_STATUSES = Object.freeze([
  'healthy',
  'degraded',
  'stale',
  'running',
  'never_run',
]);

export const JOB_STATUS_LABELS = Object.freeze({
  healthy: 'Healthy',
  degraded: 'Degraded',
  stale: 'Stale',
  running: 'Running',
  never_run: 'Never run',
});

export const JOB_STATUS_TONES = Object.freeze({
  healthy: 'positive',
  degraded: 'danger',
  stale: 'warning',
  running: 'warning',
  never_run: 'neutral',
});

export function jobStatusLabel(status) {
  return JOB_STATUS_LABELS[status] || status || 'Job';
}

export function jobStatusTone(status) {
  return JOB_STATUS_TONES[status] || 'neutral';
}

function firstQuery(value) {
  return Array.isArray(value) ? value[0] : value;
}

export function validateJobsListQuery(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const value = {};
  const status = firstQuery(source.status);
  const text = typeof status === 'string' ? status.trim() : '';

  if (text) {
    if (!JOB_STATUSES.includes(text)) errors.status = 'Choose a known job status';
    else value.status = text;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function isJobName(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 100;
}

export function jobIntervalText(seconds) {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value <= 0) return '—';
  if (value < 60) return `${value}s`;
  if (value % 86400 === 0) return `${value / 86400}d`;
  if (value % 3600 === 0) return `${value / 3600}h`;
  if (value % 60 === 0) return `${value / 60}m`;
  return `${value}s`;
}

export function jobRemainingText(milliseconds) {
  const value = Number(milliseconds);
  if (!Number.isFinite(value)) return '—';
  if (value <= 0) return 'expired';
  if (value < 60000) return `${Math.ceil(value / 1000)}s`;
  if (value < 3600000) return `${Math.ceil(value / 60000)}m`;
  if (value < 86400000) return `${Math.ceil(value / 3600000)}h`;
  return `${Math.ceil(value / 86400000)}d`;
}
