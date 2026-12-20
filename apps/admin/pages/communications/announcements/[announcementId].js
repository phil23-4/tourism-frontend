import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import AnnouncementForm from '../../../components/announcements/AnnouncementForm';
import AnnouncementPreviewPanel from '../../../components/announcements/AnnouncementPreviewPanel';
import AnnouncementSendPanel from '../../../components/announcements/AnnouncementSendPanel';
import AnnouncementStatusBadge from '../../../components/announcements/AnnouncementStatusBadge';
import {
  Badge,
  Button,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  announcementActorDetail,
  announcementCreatorName,
  announcementErrorMessage,
  announcementStatusDescription,
  formatAnnouncementAudience,
  formatAnnouncementDateTime,
  isAnnouncementEditable,
  isAnnouncementId,
  normalizeAnnouncement,
} from '../../../lib/announcements-admin';

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm leading-[22px] text-ink">
        {children}
      </dd>
    </div>
  );
}

function displayDate(value) {
  if (!value) return '—';

  return formatAnnouncementDateTime(value) || '—';
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (!guard?.props) return guard;

  const announcementId = String(context.params?.announcementId || '');

  if (!isAnnouncementId(announcementId)) {
    return { notFound: true };
  }

  return { props: { ...guard.props, announcementId } };
}

export default function AnnouncementDetailPage({ admin, announcementId }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'announcements.manage');
  const [announcement, setAnnouncement] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [previewKey, setPreviewKey] = useState(0);

  useEffect(() => {
    if (!router.isReady || router.query.notice !== 'created') return;

    setNotice(
      'Announcement draft created. Preview the audience before sending.'
    );
    router.replace(
      `/communications/announcements/${encodeURIComponent(announcementId)}`,
      undefined,
      { shallow: true }
    );
  }, [announcementId, router, router.isReady, router.query.notice]);

  useEffect(() => {
    if (!canManage) {
      setStatus('ready');
      return undefined;
    }

    let active = true;
    const controller = new AbortController();

    async function load() {
      // A mutation refresh keeps the current view mounted; only the first
      // load or a retry after an error shows the loading skeleton.
      setStatus((current) => (current === 'ready' ? current : 'loading'));
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/announcements/${encodeURIComponent(announcementId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.announcement) {
          throw new Error(
            'The API returned an unexpected announcement response.'
          );
        }

        setAnnouncement(normalizeAnnouncement(payload.announcement));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          announcementErrorMessage(
            requestError?.errorCode,
            requestError?.message ||
              'We could not load that announcement. Please try again.'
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
  }, [announcementId, canManage, reloadKey, router]);

  const refresh = () => setReloadKey((key) => key + 1);

  const handleSaved = (updated) => {
    setAnnouncement(updated);
    setNotice('Announcement draft saved.');
    setPreviewKey((key) => key + 1);
    refresh();
  };

  const handleUpdated = (updated, action) => {
    setAnnouncement(updated);
    setNotice(
      action === 'cancelled'
        ? 'Announcement cancelled. Pending notifications were marked as skipped.'
        : 'Announcement scheduled. The worker will send it; it has not been sent yet.'
    );
    refresh();
  };

  if (!canManage) {
    return (
      <AdminShell
        admin={admin}
        title="Announcement details"
        description="Review, preview and send an announcement."
      >
        <InlineMessage tone="info">
          Your account needs the{' '}
          <span className="font-medium">announcements.manage</span> permission
          to open or change announcements.
        </InlineMessage>
      </AdminShell>
    );
  }

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Announcement details"
        description="Review the audience, preview the email and manage delivery."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading announcement…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-5 w-2/3" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
            <Skeleton className="mt-2 h-4 w-2/3" />
            <div className="mt-7 grid gap-5 sm:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <div key={index}>
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="mt-3 h-4 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !announcement) {
    return (
      <AdminShell
        admin={admin}
        title="Announcement details"
        description="Review the audience, preview the email and manage delivery."
      >
        <ErrorState
          title="We could not load that announcement."
          description={
            error ||
            'The announcement may have been removed. Return to the list to try again.'
          }
          onRetry={refresh}
        >
          <Link
            href="/communications/announcements"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to announcements
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const editable = isAnnouncementEditable(announcement);
  const { roles, userIds } = announcement.audience;
  const creatorDetail = announcementActorDetail(announcement.createdBy);
  const updaterDetail = announcementActorDetail(announcement.updatedBy);

  return (
    <AdminShell
      admin={admin}
      title="Announcement details"
      description="Review the audience, preview the email and manage delivery."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/communications/announcements"
            className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
            Back to announcements
          </Link>
          <Button type="button" variant="secondary" size="sm" onClick={refresh}>
            Refresh status
          </Button>
        </div>

        {notice ? (
          <InlineMessage tone="success">{notice}</InlineMessage>
        ) : null}

        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="announcement-summary-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="admin-eyebrow">Announcement</p>
              <h2
                id="announcement-summary-heading"
                className="mt-2 break-words text-xl font-semibold leading-snug sm:text-2xl"
              >
                {announcement.title || 'Untitled announcement'}
              </h2>
            </div>
            <AnnouncementStatusBadge status={announcement.status} />
          </div>

          <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-[22px] text-ink-soft">
            {announcement.body}
          </p>

          <InlineMessage
            tone={announcement.status === 'failed' ? 'error' : 'info'}
            className="mt-4"
          >
            {announcementStatusDescription(announcement.status)}
          </InlineMessage>

          {announcement.lastError ? (
            <InlineMessage tone="error" className="mt-4">
              <span className="font-medium">Last error: </span>
              <span className="break-words">{announcement.lastError}</span>
            </InlineMessage>
          ) : null}

          <dl className="mt-5 grid gap-5 border-t border-line-soft pt-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="Audience">
              {formatAnnouncementAudience(announcement.audience)}
            </DetailItem>
            <DetailItem label="Audience rules">
              <span className="tabular-nums">
                {roles.length} {roles.length === 1 ? 'role' : 'roles'} ·{' '}
                {userIds.length}{' '}
                {userIds.length === 1 ? 'user ID' : 'user IDs'}
              </span>
            </DetailItem>
            <DetailItem label="Recipients">
              <span className="tabular-nums">
                {announcement.recipientCount}
              </span>
            </DetailItem>
            <DetailItem label="Queued notifications">
              <span className="tabular-nums">{announcement.queuedCount}</span>
            </DetailItem>
            <DetailItem label="Scheduled at">
              {displayDate(announcement.scheduledAt)}
            </DetailItem>
            <DetailItem label="Started at">
              {displayDate(announcement.startedAt)}
            </DetailItem>
            <DetailItem label="Sent at">
              {displayDate(announcement.sentAt)}
            </DetailItem>
            <DetailItem label="Cancelled at">
              {displayDate(announcement.cancelledAt)}
            </DetailItem>
            <DetailItem label="Failed at">
              {displayDate(announcement.failedAt)}
            </DetailItem>
            <DetailItem label="Created by">
              {announcementCreatorName(announcement.createdBy)}
              {creatorDetail ? (
                <span className="mt-0.5 block text-[13px] text-ink-muted">
                  {creatorDetail}
                </span>
              ) : null}
            </DetailItem>
            <DetailItem label="Updated by">
              {announcement.updatedBy ? (
                <>
                  {announcementCreatorName(announcement.updatedBy)}
                  {updaterDetail ? (
                    <span className="mt-0.5 block text-[13px] text-ink-muted">
                      {updaterDetail}
                    </span>
                  ) : null}
                </>
              ) : (
                '—'
              )}
            </DetailItem>
            <DetailItem label="Created at">
              {displayDate(announcement.createdAt)}
            </DetailItem>
          </dl>

          {roles.length || userIds.length ? (
            <div className="mt-5 grid gap-4 border-t border-line-soft pt-5 sm:grid-cols-2">
              {roles.length ? (
                <div>
                  <p className="admin-eyebrow">Audience roles</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {roles.map((role) => (
                      <Badge key={role} tone="neutral">
                        {role}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
              {userIds.length ? (
                <div>
                  <p className="admin-eyebrow">Audience user IDs</p>
                  <ul className="mt-2 max-h-40 space-y-1 overflow-auto rounded-xl bg-surface-muted p-3 font-mono text-[12px] leading-[18px] text-ink-soft">
                    {userIds.map((userId) => (
                      <li key={userId} className="break-all">
                        {userId}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {editable ? (
          <AnnouncementForm
            mode="edit"
            announcement={announcement}
            onSaved={handleSaved}
          />
        ) : (
          <InlineMessage tone="info">
            This announcement is {announcement.status} and can no longer be
            edited. Only draft announcements are editable.
          </InlineMessage>
        )}

        <AnnouncementPreviewPanel
          key={`preview-${previewKey}`}
          announcementId={announcement.id}
        />

        <AnnouncementSendPanel
          announcement={announcement}
          onUpdated={handleUpdated}
        />
      </div>
    </AdminShell>
  );
}
