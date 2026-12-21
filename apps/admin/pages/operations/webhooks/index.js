import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import WebhookStatusBadge from '../../../components/webhooks/WebhookStatusBadge';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  WEBHOOK_EVENT_PAGE_SIZE,
  WEBHOOK_EVENT_STATUSES,
  WEBHOOK_PROVIDERS,
  buildWebhookListQuery,
  validateWebhookListQuery,
  webhookProviderLabel,
  webhookStatusLabel,
} from '../../../lib/webhooks';
import {
  formatRecoveryDateTime,
  shortId,
} from '../../../lib/recovery';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function dayValue(value) {
  if (typeof value !== 'string' || !value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function initialFilters(query = {}) {
  return {
    provider:
      typeof query.provider === 'string' &&
      WEBHOOK_PROVIDERS.includes(query.provider)
        ? query.provider
        : '',
    status:
      typeof query.status === 'string' &&
      WEBHOOK_EVENT_STATUSES.includes(query.status)
        ? query.status
        : '',
    type: typeof query.type === 'string' ? query.type : '',
    eventId: typeof query.eventId === 'string' ? query.eventId : '',
    payment: typeof query.payment === 'string' ? query.payment : '',
    from: dayValue(query.from),
    to: dayValue(query.to),
  };
}

function toApiFilters(filters) {
  const raw = (value) =>
    typeof value === 'string' ? value.trim() : '';
  return {
    provider: raw(filters.provider),
    status: raw(filters.status),
    type: raw(filters.type),
    eventId: raw(filters.eventId),
    payment: raw(filters.payment),
    from: filters.from ? `${filters.from}T00:00:00.000Z` : '',
    to: filters.to ? `${filters.to}T23:59:59.999Z` : '',
  };
}

function typeLabel(type) {
  if (!type) return 'Unknown event';
  return String(type)
    .replace(/[._]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function webhookHref(event) {
  return `/operations/webhooks/${encodeURIComponent(event.id)}`;
}

function paymentId(value) {
  if (!value) return '';
  if (typeof value === 'object') return String(value.id || value._id || '');
  return String(value);
}

export default function WebhooksPage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(() => initialFilters(router.query));
  const [draft, setDraft] = useState(filters);
  const [fieldErrors, setFieldErrors] = useState({});
  const [page, setPage] = useState(1);
  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState({});
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = buildWebhookListQuery({
        ...toApiFilters(filters),
        page,
        limit: WEBHOOK_EVENT_PAGE_SIZE,
      });

      try {
        const payload = await adminRequest(
          `/api/admin/webhooks?${params}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.events)) {
          throw new Error('The API returned an unexpected webhook event list response.');
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);
        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setEvents(payload.events);
        setSummary(
          payload.summary && typeof payload.summary === 'object'
            ? payload.summary
            : {}
        );
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load webhook events. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  const applyDraft = (event) => {
    event.preventDefault();
    const validation = validateWebhookListQuery(toApiFilters(draft));

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setPage(1);
    setFilters(draft);
  };

  const selectStatus = (statusValue) => {
    setFieldErrors((current) => ({ ...current, status: undefined }));
    setPage(1);
    setDraft((current) => ({ ...current, status: statusValue }));
    setFilters((current) => ({ ...current, status: statusValue }));
  };

  const updateDraft = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const clearFilters = () => {
    const empty = {
      provider: '',
      status: '',
      type: '',
      eventId: '',
      payment: '',
      from: '',
      to: '',
    };
    setFieldErrors({});
    setDraft(empty);
    setFilters(empty);
    setPage(1);
  };

  const hasFilters = Object.values(filters).some(
    (value) => typeof value === 'string' && value.trim() !== ''
  );

  const totalCount = WEBHOOK_EVENT_STATUSES.reduce(
    (total, value) => total + Number(summary[value] || 0),
    0
  );
  const statusOptions = [
    { value: '', label: 'All', count: totalCount },
    ...WEBHOOK_EVENT_STATUSES.map((value) => ({
      value,
      label: webhookStatusLabel(value),
      count: Number(summary[value] || 0),
    })),
  ];

  const columns = [
    {
      key: 'event',
      header: 'Event',
      cellClassName: 'align-top',
      render: (event) => (
        <div className="min-w-[200px] max-w-[320px]">
          <Link
            href={webhookHref(event)}
            className="text-[13px] font-medium leading-[18px] text-ink underline underline-offset-4"
          >
            {typeLabel(event.type)}
          </Link>
          <span className="mt-0.5 block break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {event.eventId || '—'}
          </span>
          <span className="mt-0.5 block text-[12px] leading-[17px] text-ink-muted">
            {webhookProviderLabel(event.provider)}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (event) => <WebhookStatusBadge status={event.status} />,
    },
    {
      key: 'attempts',
      header: 'Attempts',
      align: 'right',
      cellClassName: 'align-top',
      render: (event) => (
        <span className="whitespace-nowrap tabular-nums text-[13px]">
          {Number(event.attempts) || 0}
          {Number(event.replayCount) ? ` / ${event.replayCount} replayed` : ''}
        </span>
      ),
    },
    {
      key: 'error',
      header: 'Error',
      cellClassName: 'align-top',
      render: (event) =>
        event.error ? (
          <span
            title={event.error}
            className="block max-w-[240px] truncate text-[12px] leading-[18px] text-danger"
          >
            {event.error}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'payment',
      header: 'Payment',
      cellClassName: 'align-top',
      render: (event) => {
        const id = paymentId(event.payment);
        if (!id) return '—';
        return (
          <Link
            href={`/finance/payments/${encodeURIComponent(id)}`}
            className="block font-mono text-[12px] leading-[18px] text-ink underline underline-offset-4"
            title={id}
          >
            {shortId(id, 8)}
          </Link>
        );
      },
    },
    {
      key: 'lastActivity',
      header: 'Last activity',
      cellClassName: 'align-top',
      render: (event) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(
            event.processedAt || event.lastReplayedAt
          ) || '—'}
        </span>
      ),
    },
    {
      key: 'open',
      header: '',
      cellClassName: 'align-top',
      render: (event) => (
        <Link
          href={webhookHref(event)}
          className="whitespace-nowrap text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View
        </Link>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Webhooks"
      description="Inspect inbound provider events, their processing attempts, errors and retained payloads."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={refresh}
        >
          Refresh
        </Button>
      }
    >
      <div className="space-y-6">
        <section className="admin-panel p-5 sm:p-6" aria-label="Webhook filters">
          <FilterChips
            label="Webhook event status"
            value={filters.status}
            onChange={selectStatus}
            options={statusOptions}
          />

          <form onSubmit={applyDraft} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              id="webhook-filter-provider"
              label="Provider"
              error={fieldErrors.provider}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.provider}
                  onChange={(event) =>
                    updateDraft('provider', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All providers</option>
                  {WEBHOOK_PROVIDERS.map((value) => (
                    <option key={value} value={value}>
                      {webhookProviderLabel(value)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="webhook-filter-type"
              label="Event type"
              error={fieldErrors.type}
              hint="For example payment_intent.payment_failed"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  maxLength="100"
                  value={draft.type}
                  onChange={(event) => updateDraft('type', event.target.value)}
                  className="admin-field font-mono text-[12px]"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="webhook-filter-event-id"
              label="Provider event ID"
              error={fieldErrors.eventId}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  maxLength="200"
                  value={draft.eventId}
                  onChange={(event) =>
                    updateDraft('eventId', event.target.value)
                  }
                  className="admin-field font-mono text-[12px]"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="webhook-filter-payment"
              label="Payment ID"
              error={fieldErrors.payment}
              hint="A payment ObjectId"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={draft.payment}
                  onChange={(event) =>
                    updateDraft('payment', event.target.value)
                  }
                  className="admin-field font-mono"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="webhook-filter-from"
              label="Received from"
              error={fieldErrors.from}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="date"
                  value={draft.from}
                  onChange={(event) => updateDraft('from', event.target.value)}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="webhook-filter-to"
              label="Received to"
              error={fieldErrors.to}
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="date"
                  value={draft.to}
                  onChange={(event) => updateDraft('to', event.target.value)}
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-end gap-3 sm:col-span-2 lg:col-span-3 lg:justify-end">
              <Button type="submit" size="sm">
                Apply filters
              </Button>
              {hasFilters ||
              Object.values(draft).some(
                (value) => typeof value === 'string' && value.trim() !== ''
              ) ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={clearFilters}
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          </form>
        </section>

        <section aria-label="Webhook events">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">Webhook events</h2>
            {status === 'ready' ? (
              <p className="text-[13px] text-ink-muted">
                <span className="tabular-nums">{totalResults}</span>{' '}
                {totalResults === 1 ? 'event' : 'events'}
                {hasFilters ? ' match these filters' : ''}
              </p>
            ) : null}
          </div>

          <DataTable
            caption="Webhook events"
            columns={columns}
            rows={status === 'ready' ? events : []}
            rowKey={(event, index) => event?.id || `webhook-${index}`}
            loading={status === 'loading'}
            loadingLabel="Loading webhook events…"
            error={status === 'error' ? error : ''}
            errorTitle="We could not load webhook events."
            onRetry={refresh}
            empty={
              <EmptyState
                variant="inline"
                title={
                  hasFilters
                    ? 'No webhook events match these filters.'
                    : 'No webhook events yet.'
                }
                description={
                  hasFilters
                    ? 'Try another provider, status, type or date range.'
                    : 'Inbound Stripe and Paynow events will appear here.'
                }
                action={
                  hasFilters ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            }
            minWidthClass="min-w-[1050px]"
          />

          {status === 'ready' && totalPages > 1 ? (
            <Pagination
              className="mt-4"
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          ) : null}
        </section>
      </div>
    </AdminShell>
  );
}
