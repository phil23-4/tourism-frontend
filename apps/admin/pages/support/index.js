import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import SupportStatusBadge, {
  SupportPriorityBadge,
} from '../../components/support/SupportBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FormField,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import { shortId } from '../../lib/recovery';
import {
  SUPPORT_CATEGORIES,
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_PAGE_SIZE,
  SUPPORT_PRIORITIES,
  SUPPORT_PRIORITY_LABELS,
  SUPPORT_SOURCES,
  SUPPORT_SOURCE_LABELS,
  SUPPORT_STATUSES,
  SUPPORT_STATUS_LABELS,
  formatSupportDateTime,
  supportCategoryLabel,
  supportChannelLabel,
  supportDirectionLabel,
  supportErrorMessage,
  supportRequesterEmail,
  supportRequesterName,
  supportSourceLabel,
  supportTicketReference,
  validateSupportListQuery,
} from '../../lib/support';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

const FILTER_KEYS = [
  'status',
  'category',
  'priority',
  'source',
  'email',
  'assignee',
  'from',
  'to',
];

const EMPTY_FILTERS = Object.freeze({
  status: '',
  category: '',
  priority: '',
  source: '',
  email: '',
  assignee: '',
  from: '',
  to: '',
});

function queryString(value) {
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === 'string' ? first : '';
}

function readInitialQuery(query) {
  const raw = {};

  for (const key of FILTER_KEYS) raw[key] = queryString(query?.[key]);

  const validation = validateSupportListQuery({
    ...raw,
    page: queryString(query?.page) || 1,
    limit: SUPPORT_PAGE_SIZE,
  });
  const filters = {};

  for (const key of FILTER_KEYS) filters[key] = validation.value[key] || '';

  return {
    draft: raw,
    filters,
    page: validation.value.page || 1,
    fieldErrors: validation.valid ? {} : validation.errors,
  };
}

export default function SupportTicketsPage({ admin }) {
  const router = useRouter();
  const [initial] = useState(() => readInitialQuery(router.query));
  const [draft, setDraft] = useState(initial.draft);
  const [filters, setFilters] = useState(initial.filters);
  const [fieldErrors, setFieldErrors] = useState(initial.fieldErrors);
  const [page, setPage] = useState(initial.page);
  const [tickets, setTickets] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [assigneeOptions, setAssigneeOptions] = useState([]);
  const [assigneesUnavailable, setAssigneesUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadAssignees() {
      try {
        const payload = await adminRequest(
          '/api/admin/support-tickets/assignees',
          { signal: controller.signal }
        );

        if (!active) return;

        setAssigneeOptions(
          Array.isArray(payload?.assignees) ? payload.assignees : []
        );
        setAssigneesUnavailable(payload?.unavailable === true);
      } catch (assigneeError) {
        if (!active || assigneeError?.name === 'AbortError') return;

        if (assigneeError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setAssigneeOptions([]);
        setAssigneesUnavailable(true);
      }
    }

    loadAssignees();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(SUPPORT_PAGE_SIZE),
      });

      for (const key of FILTER_KEYS) {
        if (filters[key]) params.set(key, filters[key]);
      }

      try {
        const payload = await adminRequest(
          `/api/admin/support-tickets?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setTickets(Array.isArray(payload?.tickets) ? payload.tickets : []);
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
          supportErrorMessage(
            requestError,
            'We could not load support tickets. Please try again.'
          )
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

  const updateDraft = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const applyFilters = (event) => {
    event.preventDefault();

    const validation = validateSupportListQuery({
      ...draft,
      page: 1,
      limit: SUPPORT_PAGE_SIZE,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});

    const next = {};
    for (const key of FILTER_KEYS) next[key] = validation.value[key] || '';

    setPage(1);
    setFilters(next);
  };

  const clearFilters = () => {
    setDraft(EMPTY_FILTERS);
    setFieldErrors({});
    setPage(1);
    setFilters(EMPTY_FILTERS);
  };

  const knownAssignee = assigneeOptions.some(
    (option) => String(option.id) === draft.assignee
  );

  const columns = [
    {
      key: 'ticket',
      header: 'Ticket',
      cellClassName: 'align-top',
      render: (ticket) => (
        <div className="min-w-[220px] max-w-[340px]">
          <Link
            href={`/support/${encodeURIComponent(ticket.id)}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            {supportTicketReference(ticket)}
          </Link>
          <Link
            href={`/support/${encodeURIComponent(ticket.id)}`}
            className="mt-1 block break-words text-sm leading-[22px] text-ink-soft underline-offset-4 hover:underline"
          >
            {ticket.subject || 'No subject'}
          </Link>
          <p className="mt-1 text-[12px] leading-[16px] text-ink-muted">
            Source: {supportSourceLabel(ticket.source)}
          </p>
        </div>
      ),
    },
    {
      key: 'requester',
      header: 'Requester',
      cellClassName: 'align-top',
      render: (ticket) => {
        const email = supportRequesterEmail(ticket);

        return (
          <div className="min-w-[160px] max-w-[240px]">
            <p className="text-sm font-medium text-ink">
              {supportRequesterName(ticket) || 'Unknown requester'}
            </p>
            {email ? (
              <p className="mt-1 break-all text-[13px] leading-[18px] text-ink-muted">
                {email}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'category',
      header: 'Category / priority',
      cellClassName: 'align-top',
      render: (ticket) => (
        <div className="min-w-[130px] space-y-2">
          <p className="text-sm leading-[22px] text-ink-soft">
            {supportCategoryLabel(ticket.category)}
          </p>
          <SupportPriorityBadge priority={ticket.priority} />
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (ticket) => <SupportStatusBadge status={ticket.status} />,
    },
    {
      key: 'assignee',
      header: 'Assignee',
      cellClassName: 'align-top',
      render: (ticket) => {
        const assignee =
          ticket.assignee && typeof ticket.assignee === 'object'
            ? ticket.assignee
            : null;

        if (assignee) {
          return (
            <div className="min-w-[130px]">
              <p className="text-sm leading-[22px] text-ink">
                {assignee.username || assignee.email || 'Team member'}
              </p>
              {assignee.email && assignee.username ? (
                <p className="mt-1 break-all text-[12px] leading-[16px] text-ink-muted">
                  {assignee.email}
                </p>
              ) : null}
            </div>
          );
        }

        return (
          <span className="text-[13px] leading-[18px] text-ink-muted">
            {ticket.assignee
              ? `User ${shortId(ticket.assignee)}`
              : 'Unassigned'}
          </span>
        );
      },
    },
    {
      key: 'activity',
      header: 'Last message / updated',
      cellClassName: 'align-top',
      render: (ticket) => {
        const last =
          ticket.lastMessage && typeof ticket.lastMessage === 'object'
            ? ticket.lastMessage
            : null;

        return (
          <div className="min-w-[210px] max-w-[300px]">
            {last ? (
              <>
                <p className="text-[13px] leading-[18px] text-ink">
                  {formatSupportDateTime(last.createdAt) || '—'}
                </p>
                <p className="mt-1 break-words text-[13px] leading-[18px] text-ink-muted">
                  <span className="font-medium text-ink-soft">
                    {supportDirectionLabel(last.direction)} ·{' '}
                    {supportChannelLabel(last.channel)}:
                  </span>{' '}
                  {last.body || '—'}
                </p>
              </>
            ) : (
              <p className="text-[13px] leading-[18px] text-ink-muted">
                No messages yet
              </p>
            )}
            <p className="mt-1 text-[12px] leading-[16px] text-ink-muted">
              Updated {formatSupportDateTime(ticket.updatedAt) || '—'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'messages',
      header: 'Messages',
      cellClassName: 'align-top',
      render: (ticket) => (
        <span className="tabular-nums text-sm text-ink-soft">
          {Math.max(0, Number(ticket.messageCount) || 0)}
        </span>
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="Support tickets"
      description="Review, reply to and manage traveller support requests."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      <div className="admin-panel p-5 sm:p-6">
        <form onSubmit={applyFilters} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              id="support-filter-status"
              label="Status"
              optional
              error={fieldErrors.status}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.status}
                  onChange={(event) =>
                    updateDraft('status', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All statuses</option>
                  {SUPPORT_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {SUPPORT_STATUS_LABELS[value]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="support-filter-category"
              label="Category"
              optional
              error={fieldErrors.category}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.category}
                  onChange={(event) =>
                    updateDraft('category', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All categories</option>
                  {SUPPORT_CATEGORIES.map((value) => (
                    <option key={value} value={value}>
                      {SUPPORT_CATEGORY_LABELS[value]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="support-filter-priority"
              label="Priority"
              optional
              error={fieldErrors.priority}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.priority}
                  onChange={(event) =>
                    updateDraft('priority', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All priorities</option>
                  {SUPPORT_PRIORITIES.map((value) => (
                    <option key={value} value={value}>
                      {SUPPORT_PRIORITY_LABELS[value]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="support-filter-source"
              label="Source"
              optional
              error={fieldErrors.source}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.source}
                  onChange={(event) =>
                    updateDraft('source', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All sources</option>
                  {SUPPORT_SOURCES.map((value) => (
                    <option key={value} value={value}>
                      {SUPPORT_SOURCE_LABELS[value]}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField
              id="support-filter-email"
              label="Requester email"
              optional
              error={fieldErrors.email}
              hint="Exact email address, case-insensitive."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="email"
                  value={draft.email}
                  onChange={(event) =>
                    updateDraft('email', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  autoComplete="off"
                />
              )}
            </FormField>

            <FormField
              id="support-filter-assignee"
              label="Assignee"
              optional
              error={fieldErrors.assignee}
              hint={
                assigneesUnavailable
                  ? 'Some assignee options could not be loaded; the list may be incomplete.'
                  : 'Filter by the person currently assigned.'
              }
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={draft.assignee}
                  onChange={(event) =>
                    updateDraft('assignee', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                >
                  <option value="">All assignees</option>
                  {assigneeOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name ||
                        option.username ||
                        option.email ||
                        'Team member'}
                    </option>
                  ))}
                  {draft.assignee && !knownAssignee ? (
                    <option value={draft.assignee}>
                      Assignee {shortId(draft.assignee)}
                    </option>
                  ) : null}
                </select>
              )}
            </FormField>

            <FormField
              id="support-filter-from"
              label="From"
              optional
              error={fieldErrors.from}
              hint="Created on or after this date (UTC)."
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="date"
                  value={draft.from}
                  onChange={(event) =>
                    updateDraft('from', event.target.value)
                  }
                  className="admin-field"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>

            <FormField
              id="support-filter-to"
              label="To"
              optional
              error={fieldErrors.to}
              hint="Created before this date (UTC)."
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
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit">Apply filters</Button>
            <Button type="button" variant="soft" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </form>
      </div>

      <div className="mt-6">
        <DataTable
          caption="Support tickets"
          columns={columns}
          rows={tickets}
          loading={status === 'loading'}
          loadingLabel="Loading support tickets…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load support tickets."
          onRetry={() => setReloadKey((key) => key + 1)}
          empty={
            <EmptyState
              variant="inline"
              title="No support tickets match these filters."
              description="Try a different status, category, priority, source, assignee or date range."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[1250px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'ticket' : 'tickets'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          ) : null}
        </div>
      ) : null}
    </AdminShell>
  );
}
