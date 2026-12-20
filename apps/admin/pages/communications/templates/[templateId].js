import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import TemplateForm from '../../../components/notification-templates/TemplateForm';
import TemplatePreviewPanel from '../../../components/notification-templates/TemplatePreviewPanel';
import TemplateResendPanel from '../../../components/notification-templates/TemplateResendPanel';
import TemplateStatusBadge from '../../../components/notification-templates/TemplateStatusBadge';
import TemplateVersionHistory from '../../../components/notification-templates/TemplateVersionHistory';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  NOTIFICATION_TEMPLATE_MAX_PAGE_SIZE,
  formatNotificationTemplateDateTime,
  isNotificationTemplateId,
  normalizeNotificationTemplate,
  notificationTemplateChannelLabel,
  notificationTemplateErrorMessage,
  notificationTemplateStatusLabel,
} from '../../../lib/notification-templates';

function DetailItem({ label, children }) {
  const empty =
    children === undefined || children === null || children === '';

  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm leading-[22px] text-ink">
        {empty ? '—' : children}
      </dd>
    </div>
  );
}

function ReferenceId({ value }) {
  if (!value) return '—';

  return (
    <span className="break-all font-mono text-[12px] leading-[18px]">
      {value}
    </span>
  );
}

function UserReference({ value }) {
  if (!value) return '—';

  if (!isNotificationTemplateId(value)) {
    return <ReferenceId value={value} />;
  }

  return (
    <Link
      href={`/people/${encodeURIComponent(value)}`}
      className="break-all font-mono text-[12px] leading-[18px] text-ink underline underline-offset-4"
    >
      {value}
    </Link>
  );
}

function templatesHref(template, extra = {}) {
  const params = new URLSearchParams();

  if (template?.key) params.set('key', template.key);
  if (template?.channel) params.set('channel', template.channel);
  if (template?.locale) params.set('locale', template.locale);

  Object.entries(extra).forEach(([field, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.set(field, String(value));
    }
  });

  return `/communications/templates?${params.toString()}`;
}

const DESCRIPTION =
  'Inspect this version, edit a draft, publish or archive it, preview the rendered message and send a one-off resend.';

export async function getServerSideProps(context) {
  const templateId = String(context.params?.templateId || '');

  if (!isNotificationTemplateId(templateId)) {
    return { notFound: true };
  }

  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      templateId,
      created: context.query?.created === '1',
    },
  };
}

export default function NotificationTemplateDetailPage({
  admin,
  templateId,
  created = false,
}) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'templates.manage');
  const [template, setTemplate] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(
    created
      ? 'Draft created. Edit it below, then publish it when it is ready to send.'
      : ''
  );
  const [reloadKey, setReloadKey] = useState(0);
  const [versions, setVersions] = useState([]);
  const [versionTotal, setVersionTotal] = useState(0);
  const [historyStatus, setHistoryStatus] = useState('loading');
  const [historyError, setHistoryError] = useState('');
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishPending, setPublishPending] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivePending, setArchivePending] = useState(false);
  const [archiveError, setArchiveError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadHistory(next) {
      setHistoryStatus('loading');
      setHistoryError('');

      const params = new URLSearchParams({
        key: next.key,
        channel: next.channel,
        locale: next.locale,
        page: '1',
        limit: String(NOTIFICATION_TEMPLATE_MAX_PAGE_SIZE),
      });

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

        setVersions(payload.templates.map(normalizeNotificationTemplate));
        setVersionTotal(Math.max(0, Number(payload?.totalResults) || 0));
        setHistoryStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setHistoryError(
          notificationTemplateErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not load the version history. Please try again.'
          )
        );
        setHistoryStatus('error');
      }
    }

    async function load() {
      setError('');
      setStatus((current) => (current === 'ready' ? 'ready' : 'loading'));

      try {
        const payload = await adminRequest(
          `/api/admin/notification-templates/${encodeURIComponent(templateId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (
          !payload?.template ||
          typeof payload.template !== 'object' ||
          Array.isArray(payload.template)
        ) {
          throw new Error(
            'The API returned an unexpected notification template response.'
          );
        }

        const next = normalizeNotificationTemplate(payload.template);

        if (!next.id) next.id = templateId;

        setTemplate(next);
        setStatus('ready');
        await loadHistory(next);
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
              'We could not load that notification template. Please try again.'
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
  }, [reloadKey, router, templateId]);

  const refresh = () => setReloadKey((key) => key + 1);

  const handleDraftSaved = (saved) => {
    if (saved?.id) setTemplate(saved);
    setNotice(`Draft version ${saved?.version ?? template?.version ?? ''} saved.`);
    refresh();
  };

  const openPublish = () => {
    setNotice('');
    setPublishError('');
    setPublishOpen(true);
  };

  const confirmPublish = async () => {
    if (publishPending) return;

    setPublishPending(true);
    setPublishError('');

    try {
      const payload = await adminRequest(
        `/api/admin/notification-templates/${encodeURIComponent(
          templateId
        )}/publish`,
        { method: 'POST' }
      );

      if (
        !payload?.template ||
        typeof payload.template !== 'object' ||
        Array.isArray(payload.template)
      ) {
        throw new Error(
          'The API returned an unexpected notification template response.'
        );
      }

      const saved = normalizeNotificationTemplate(payload.template);

      setTemplate(saved);
      setPublishPending(false);
      setPublishOpen(false);
      setNotice(
        `Version ${saved.version || template?.version || ''} published. Any previously published version for this key, channel and locale was archived.`
      );
      refresh();
    } catch (requestError) {
      if (requestError?.status === 401) {
        setPublishPending(false);
        await router.replace('/signin');
        return;
      }

      setPublishPending(false);
      setPublishError(
        notificationTemplateErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not publish that notification template. Please try again.'
        )
      );
    }
  };

  const openArchive = () => {
    setNotice('');
    setArchiveError('');
    setArchiveOpen(true);
  };

  const confirmArchive = async () => {
    if (archivePending) return;

    setArchivePending(true);
    setArchiveError('');

    try {
      const payload = await adminRequest(
        `/api/admin/notification-templates/${encodeURIComponent(
          templateId
        )}/archive`,
        { method: 'POST' }
      );

      if (
        !payload?.template ||
        typeof payload.template !== 'object' ||
        Array.isArray(payload.template)
      ) {
        throw new Error(
          'The API returned an unexpected notification template response.'
        );
      }

      const saved = normalizeNotificationTemplate(payload.template);

      setTemplate(saved);
      setArchivePending(false);
      setArchiveOpen(false);
      setNotice(`Version ${saved.version || template?.version || ''} archived.`);
      refresh();
    } catch (requestError) {
      if (requestError?.status === 401) {
        setArchivePending(false);
        await router.replace('/signin');
        return;
      }

      setArchivePending(false);
      setArchiveError(
        notificationTemplateErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not archive that notification template. Please try again.'
        )
      );
    }
  };

  if (status === 'loading') {
    return (
      <AdminShell admin={admin} title="Notification template" description={DESCRIPTION}>
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading notification template…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-4 h-8 w-72 max-w-full" />
            <Skeleton className="mt-4 h-4 w-48" />
            <div className="mt-7 grid gap-5 sm:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index}>
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="mt-3 h-4 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-4 w-64 max-w-full" />
            <Skeleton className="mt-6 h-36 w-full rounded-2xl" />
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !template) {
    return (
      <AdminShell admin={admin} title="Notification template" description={DESCRIPTION}>
        <ErrorState
          title="We could not load that notification template."
          description={
            error ||
              'The template may have been removed. Return to the template list to try again.'
          }
          onRetry={refresh}
        >
          <Link
            href="/communications/templates"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to notification templates
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const isDraft = template.status === 'draft';
  const isPublished = template.status === 'published';
  const isArchived = template.status === 'archived';
  const channelLabel = notificationTemplateChannelLabel(template.channel);
  const newDraftHref = templatesHref(template, { new: '1' });
  const hasOtherPublished = versions.some(
    (entry) => entry.status === 'published' && entry.id !== template.id
  );

  return (
    <AdminShell
      admin={admin}
      title={template.key || 'Notification template'}
      description={DESCRIPTION}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/communications/templates"
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink underline underline-offset-4"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
            All templates
          </Link>
          <Button variant="secondary" size="sm" onClick={refresh}>
            Refresh
          </Button>
        </div>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="notification-template-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="admin-eyebrow">Notification template</p>
              <h2
                id="notification-template-detail-heading"
                className="mt-1 break-words font-mono text-xl font-semibold"
              >
                {template.key || '—'}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
                <span>{channelLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{template.locale || '—'}</span>
                <span aria-hidden="true">·</span>
                <span>Version {template.version || '—'}</span>
                <span aria-hidden="true">·</span>
                <span>{notificationTemplateStatusLabel(template.status)}</span>
              </div>
            </div>
            <TemplateStatusBadge status={template.status} />
          </div>

          <dl className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="Template id">
              <ReferenceId value={template.id} />
            </DetailItem>
            <DetailItem label="Channel">{channelLabel}</DetailItem>
            <DetailItem label="Locale">
              <span className="font-mono">{template.locale || '—'}</span>
            </DetailItem>
            <DetailItem label="Version">
              {template.version ? `v${template.version}` : '—'}
            </DetailItem>
            <DetailItem label="Status">
              {notificationTemplateStatusLabel(template.status)}
            </DetailItem>
            <DetailItem label="Published at">
              {formatNotificationTemplateDateTime(template.publishedAt)}
            </DetailItem>
            <DetailItem label="Created at">
              {formatNotificationTemplateDateTime(template.createdAt)}
            </DetailItem>
            <DetailItem label="Updated at">
              {formatNotificationTemplateDateTime(template.updatedAt)}
            </DetailItem>
            <DetailItem label="Created by">
              <UserReference value={template.createdBy} />
            </DetailItem>
            <DetailItem label="Updated by">
              <UserReference value={template.updatedBy} />
            </DetailItem>
            <DetailItem label="Variables">
              {template.variables.length ? (
                <span className="break-words font-mono text-[12px] leading-[18px]">
                  {template.variables.join(', ')}
                </span>
              ) : (
                '—'
              )}
            </DetailItem>
          </dl>
        </section>

        {isPublished ? (
          <InlineMessage tone="warning">
            <p className="font-medium">This published version is immutable.</p>
            <p className="mt-1">
              Published templates cannot be edited. To change the message,
              create a new draft for this key, channel and locale. Publishing
              that draft automatically archives this version and stops it from
              being used for sends.
            </p>
          </InlineMessage>
        ) : null}

        {isArchived ? (
          <InlineMessage tone="warning">
            <p className="font-medium">This archived version is immutable.</p>
            <p className="mt-1">
              Archived templates are read-only: they cannot be edited,
              published or resent. They stay visible here and in the version
              history. Create a new draft to send an updated message.
            </p>
          </InlineMessage>
        ) : null}

        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="notification-template-actions-heading"
        >
          <p className="admin-eyebrow">Actions</p>
          <h2
            id="notification-template-actions-heading"
            className="mt-1 text-lg font-semibold"
          >
            Version controls
          </h2>

          {canManage ? (
            <>
              <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
                {isDraft
                  ? 'Publishing makes this draft the active version. Any previously published version for this key, channel and locale is archived. Archived versions are read-only.'
                  : 'Only drafts can be edited or published. Create a new draft for this key, channel and locale to take the next version number.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {isDraft ? (
                  <>
                    <Button size="sm" onClick={openPublish}>
                      Publish version
                    </Button>
                    <Button
                      size="sm"
                      variant="danger-subtle"
                      onClick={openArchive}
                    >
                      Archive version
                    </Button>
                  </>
                ) : null}
                {isPublished ? (
                  <Button
                    size="sm"
                    variant="danger-subtle"
                    onClick={openArchive}
                  >
                    Archive version
                  </Button>
                ) : null}
                {!isDraft ? (
                  <Link
                    href={newDraftHref}
                    className="inline-flex h-9 items-center rounded-full border border-line-soft px-4 text-[13px] font-medium text-ink underline underline-offset-4"
                  >
                    New draft for this key
                  </Link>
                ) : null}
              </div>
            </>
          ) : (
            <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
              You have read-only access to notification templates. Editing,
              publishing, archiving and resending require the
              templates.manage permission. You can still preview any version.
            </p>
          )}
        </section>

        {isDraft && canManage ? (
          <TemplateForm
            mode="edit"
            template={template}
            onSaved={handleDraftSaved}
          />
        ) : null}

        <TemplatePreviewPanel templateId={templateId} />

        {isPublished ? (
          canManage ? (
            <TemplateResendPanel
              templateId={templateId}
              channel={template.channel}
            />
          ) : (
            <InlineMessage tone="info">
              Resending a published template requires the templates.manage
              permission.
            </InlineMessage>
          )
        ) : canManage ? (
          <InlineMessage tone="info">
            {isDraft
              ? 'Only published templates can be resent. Publish this draft first.'
              : 'Archived templates cannot be resent. Create and publish a new draft instead.'}
          </InlineMessage>
        ) : null}

        <TemplateVersionHistory
          template={template}
          versions={versions}
          totalResults={versionTotal}
          loading={historyStatus === 'loading'}
          error={historyStatus === 'error' ? historyError : ''}
          onRetry={refresh}
        />
      </div>

      <ConfirmDialog
        open={publishOpen}
        onClose={() => {
          if (publishPending) return;
          setPublishOpen(false);
          setPublishError('');
        }}
        title={`Publish version ${template.version || ''}?`}
        description={`Publishing makes version ${template.version || ''} of ${
          template.key || 'this template'
        } (${channelLabel}, ${template.locale || '—'}) the active version.${
          hasOtherPublished
            ? ' The currently published version will be archived and become read-only.'
            : ' Any previously published version for this key, channel and locale is archived.'
        } This draft cannot be edited after it is published.`}
        confirmLabel="Publish version"
        pendingLabel="Publishing version…"
        pending={publishPending}
        error={publishError}
        onConfirm={confirmPublish}
      />

      <ConfirmDialog
        open={archiveOpen}
        onClose={() => {
          if (archivePending) return;
          setArchiveOpen(false);
          setArchiveError('');
        }}
        title={`Archive version ${template.version || ''}?`}
        description={
          isPublished
            ? 'Archiving stops this published version from being used for sends. It stays in the version history as a read-only archived record. To send again, create a new draft and publish it.'
            : 'Archiving makes this draft a read-only record. Archived templates cannot be edited or published. You can create a new draft for this key, channel and locale at any time.'
        }
        confirmLabel="Archive version"
        pendingLabel="Archiving version…"
        tone="danger"
        pending={archivePending}
        error={archiveError}
        onConfirm={confirmArchive}
      />
    </AdminShell>
  );
}
