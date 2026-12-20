import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import TemplateForm from '../../../components/notification-templates/TemplateForm';
import TemplateList from '../../../components/notification-templates/TemplateList';
import {
  Button,
  FormField,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  NOTIFICATION_TEMPLATE_CHANNELS,
  NOTIFICATION_TEMPLATE_CHANNEL_LABELS,
  NOTIFICATION_TEMPLATE_PAGE_SIZE,
  NOTIFICATION_TEMPLATE_STATUSES,
  NOTIFICATION_TEMPLATE_STATUS_LABELS,
  normalizeNotificationTemplate,
  notificationTemplateErrorMessage,
} from '../../../lib/notification-templates';

const EMPTY_FILTERS = Object.freeze({
  key: '',
  channel: '',
  locale: '',
  status: '',
});

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function queryText(value) {
  const first = firstQueryValue(value);
  return typeof first === 'string' ? first : '';
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  const query = context.query || {};
  const channel = queryText(query.channel);
  const status = queryText(query.status);

  return {
    props: {
      ...guard.props,
      initialFilters: {
        key: queryText(query.key),
        channel: NOTIFICATION_TEMPLATE_CHANNELS.includes(channel) ? channel : '',
        locale: queryText(query.locale),
        status: NOTIFICATION_TEMPLATE_STATUSES.includes(status) ? status : '',
      },
      openCreate: queryText(query.new) === '1',
    },
  };
}

export default function NotificationTemplatesPage({
  admin,
  initialFilters = EMPTY_FILTERS,
  openCreate = false,
}) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'templates.manage');
  const [filters, setFilters] = useState(initialFilters);
  const [keyInput, setKeyInput] = useState(initialFilters.key || '');
  const [localeInput, setLocaleInput] = useState(initialFilters.locale || '');
  const [page, setPage] = useState(1);
  const [templates, setTemplates] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [editorOpen, setEditorOpen] = useState(
    Boolean(openCreate) && canManage
  );
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(NOTIFICATION_TEMPLATE_PAGE_SIZE),
      });

      if (filters.key) params.set('key', filters.key);
      if (filters.channel) params.set('channel', filters.channel);
      if (filters.locale) params.set('locale', filters.locale);
      if (filters.status) params.set('status', filters.status);

      try {
        const payload = await adminRequest(
          `/api/admin/notification-templates?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.templates)) {
          throw new Error(
            'The API returned an unexpected notification template list response.'
          );
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setTemplates(payload.templates.map(normalizeNotificationTemplate));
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
          notificationTemplateErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not load notification templates. Please try again.'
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

  const filtered = Boolean(
    filters.key || filters.channel || filters.locale || filters.status
  );

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setFilters((current) => ({
      ...current,
      key: keyInput.trim(),
      locale: localeInput.trim(),
    }));
  };

  const applySelectFilter = (field, value) => {
    setPage(1);
    setFilters((current) => ({
      ...current,
      key: keyInput.trim(),
      locale: localeInput.trim(),
      [field]: value,
    }));
  };

  const clearFilters = () => {
    setPage(1);
    setFilters({ ...EMPTY_FILTERS });
    setKeyInput('');
    setLocaleInput('');
  };

  const showVersions = (template) => {
    const next = {
      key: template.key || '',
      channel: template.channel || '',
      locale: template.locale || '',
      status: '',
    };

    setPage(1);
    setFilters(next);
    setKeyInput(next.key);
    setLocaleInput(next.locale);
    setNotice('');
  };

  const openCreateForm = () => {
    setNotice('');
    setEditorOpen(true);
  };

  const handleCreated = async (saved) => {
    if (saved?.id) {
      await router.push(
        `/communications/templates/${encodeURIComponent(saved.id)}?created=1`
      );
      return;
    }

    setEditorOpen(false);
    setNotice('Notification template draft created.');
    setReloadKey((key) => key + 1);
  };

  const editorInitialValues = {
    key: filters.key,
    channel: filters.channel || 'email',
    locale: filters.locale || 'en',
  };

  return (
    <AdminShell
      admin={admin}
      title="Notification templates"
      description="Create versioned email, SMS and WhatsApp templates. Only drafts can be edited; published and archived versions stay immutable."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={status === 'loading'}
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Refresh
          </Button>
          {canManage ? (
            <Button
              size="sm"
              onClick={openCreateForm}
              disabled={editorOpen}
            >
              New template draft
            </Button>
          ) : null}
        </div>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      {!canManage ? (
        <InlineMessage tone="info" className="mb-4">
          You have read-only access to notification templates. Publishing,
          editing, archiving and resending require the templates.manage
          permission.
        </InlineMessage>
      ) : null}

      <div className="space-y-6">
        {editorOpen && canManage ? (
          <TemplateForm
            mode="create"
            initialValues={editorInitialValues}
            onSaved={handleCreated}
            onCancel={() => setEditorOpen(false)}
          />
        ) : null}

        <section
          className="admin-panel p-5 sm:p-6"
          aria-label="Notification template filters"
        >
          <form onSubmit={applyFilters} noValidate>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField
                id="notification-template-filter-channel"
                label="Channel"
              >
                {({ id }) => (
                  <select
                    id={id}
                    name="channel"
                    value={filters.channel}
                    onChange={(event) =>
                      applySelectFilter('channel', event.target.value)
                    }
                    className="admin-field"
                  >
                    <option value="">All channels</option>
                    {NOTIFICATION_TEMPLATE_CHANNELS.map((channel) => (
                      <option key={channel} value={channel}>
                        {NOTIFICATION_TEMPLATE_CHANNEL_LABELS[channel]}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField
                id="notification-template-filter-status"
                label="Status"
              >
                {({ id }) => (
                  <select
                    id={id}
                    name="status"
                    value={filters.status}
                    onChange={(event) =>
                      applySelectFilter('status', event.target.value)
                    }
                    className="admin-field"
                  >
                    <option value="">All statuses</option>
                    {NOTIFICATION_TEMPLATE_STATUSES.map((statusValue) => (
                      <option key={statusValue} value={statusValue}>
                        {NOTIFICATION_TEMPLATE_STATUS_LABELS[statusValue]}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField
                id="notification-template-filter-key"
                label="Key (exact match)"
              >
                {({ id }) => (
                  <input
                    id={id}
                    name="key"
                    type="search"
                    autoComplete="off"
                    maxLength={120}
                    placeholder="e.g. booking.confirmation"
                    value={keyInput}
                    onChange={(event) => setKeyInput(event.target.value)}
                    className="admin-field font-mono"
                  />
                )}
              </FormField>

              <FormField
                id="notification-template-filter-locale"
                label="Locale"
              >
                {({ id }) => (
                  <input
                    id={id}
                    name="locale"
                    type="search"
                    autoComplete="off"
                    maxLength={20}
                    placeholder="e.g. en"
                    value={localeInput}
                    onChange={(event) => setLocaleInput(event.target.value)}
                    className="admin-field font-mono"
                  />
                )}
              </FormField>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button type="submit" variant="soft">
                Apply filters
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={clearFilters}
                disabled={!filtered && !keyInput && !localeInput}
              >
                Clear filters
              </Button>
              <p className="text-[13px] text-ink-muted">
                The key filter is an exact match. Use “Versions” on a row to
                list every version for that key, channel and locale.
              </p>
            </div>
          </form>
        </section>

        <div>
          <TemplateList
            templates={templates}
            loading={status === 'loading'}
            error={status === 'error' ? error : ''}
            filtered={filtered}
            onRetry={() => setReloadKey((key) => key + 1)}
            onShowVersions={showVersions}
            onClearFilters={clearFilters}
          />
        </div>

        {status === 'ready' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              <span className="tabular-nums">{totalResults}</span>{' '}
              {totalResults === 1 ? 'template version' : 'template versions'}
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
      </div>
    </AdminShell>
  );
}
