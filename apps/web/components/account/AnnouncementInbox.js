import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  ANNOUNCEMENT_PAGE_SIZE,
  formatAnnouncementDate,
  notifyAnnouncementUnread,
  replaceAnnouncementDelivery,
  setAnnouncementReadAt,
} from '../../lib/announcements';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

export default function AnnouncementInbox() {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setStatus('loading');
      setError('');
      setActionError('');

      try {
        const payload = await clientRequest(
          `/api/account/announcements?limit=${ANNOUNCEMENT_PAGE_SIZE}`
        );

        if (!active) return;

        const results = Array.isArray(payload?.results) ? payload.results : [];
        const count = Number(payload?.unreadCount);

        setItems(results);
        setNextCursor(payload?.nextCursor || null);
        setUnreadCount(Number.isFinite(count) ? Math.max(0, count) : 0);
        setStatus('ready');
        notifyAnnouncementUnread(count);
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath('/account/announcements', sessionNoticeFromError(requestError))
          );
          return;
        }

        setError(
          requestError?.message ||
            'We could not load your announcements. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [reloadKey, router]);

  async function handleLoadMore() {
    if (!nextCursor || loadingMore || busyId) return;

    setLoadingMore(true);
    setLoadMoreError('');

    try {
      const payload = await clientRequest(
        `/api/account/announcements?limit=${ANNOUNCEMENT_PAGE_SIZE}&cursor=${encodeURIComponent(
          nextCursor
        )}`
      );

      const incoming = Array.isArray(payload?.results) ? payload.results : [];
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...incoming.filter((item) => !seen.has(item.id))];
      });
      setNextCursor(payload?.nextCursor || null);

      const count = Number(payload?.unreadCount);
      if (Number.isFinite(count)) {
        setUnreadCount(Math.max(0, count));
        notifyAnnouncementUnread(count);
      }
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath('/account/announcements', sessionNoticeFromError(requestError))
        );
        return;
      }

      setLoadMoreError(
        requestError?.message ||
          'We could not load more announcements. Please try again.'
      );
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleMarkRead(item) {
    const announcementId = item?.announcementId;

    if (!announcementId || item?.readAt || busyId) return;

    // Keep a snapshot so a failed request can put the item and the shared
    // unread count back exactly as they were. Only one read can be in flight.
    const previousItems = items;
    const previousUnread = unreadCount;
    const optimisticReadAt = new Date().toISOString();

    setBusyId(announcementId);
    setActionError('');
    setItems(setAnnouncementReadAt(items, announcementId, optimisticReadAt));

    const optimisticUnread = Math.max(0, previousUnread - 1);
    setUnreadCount(optimisticUnread);
    notifyAnnouncementUnread(optimisticUnread);

    try {
      const payload = await clientRequest(
        `/api/account/announcements/${encodeURIComponent(
          announcementId
        )}/read`,
        { method: 'POST' }
      );

      if (payload?.delivery) {
        setItems((current) =>
          replaceAnnouncementDelivery(current, payload.delivery)
        );
      }

      const resolvedUnread =
        typeof payload?.unreadCount === 'number'
          ? Math.max(0, payload.unreadCount)
          : optimisticUnread;
      setUnreadCount(resolvedUnread);
      notifyAnnouncementUnread(resolvedUnread);
    } catch (requestError) {
      setItems(previousItems);
      setUnreadCount(previousUnread);
      notifyAnnouncementUnread(previousUnread);

      if (requestError?.status === 401) {
        router.replace(
          signInPath('/account/announcements', sessionNoticeFromError(requestError))
        );
        return;
      }

      setActionError(
        requestError?.message ||
          'We could not mark that announcement as read. Please try again.'
      );
    } finally {
      setBusyId('');
    }
  }

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your announcements…</p>
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="rounded-2xl border border-[#ebe8e1] bg-white p-5 sm:p-6"
          >
            <div className="h-4 w-48 animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-3 h-3 w-36 animate-pulse rounded-full bg-[#f3f1eb]" />
            <div className="mt-5 h-14 w-full animate-pulse rounded-xl bg-[#f7f6f2]" />
          </div>
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5"
      >
        <p className="text-sm leading-6 text-ink-soft">{error}</p>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="btn-dark btn-sm mt-4"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div>
      <p
        role="status"
        aria-live="polite"
        className="text-sm font-medium text-ink-soft"
      >
        {unreadCount > 0
          ? `${unreadCount} unread announcement${
              unreadCount === 1 ? '' : 's'
            }`
          : 'You are all caught up.'}
      </p>

      {actionError ? (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          {actionError}
        </p>
      ) : null}

      {items.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[#d8d3ca] bg-[#fbfaf7] px-6 py-12 text-center">
          <p className="text-sm text-ink-muted">
            You have no announcements yet. Updates sent to your account will
            appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-4">
          {items.map((item) => {
            const unread = !item.readAt;
            const busy = busyId === item.announcementId;

            return (
              <li
                key={item.id || item.announcementId}
                className={`rounded-2xl border p-5 sm:p-6 ${
                  unread
                    ? 'border-[#cbdfd2] bg-[#f9fcfa]'
                    : 'border-[#ebe8e1] bg-white'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">
                        {item.title || 'Announcement'}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] ${
                          unread
                            ? 'bg-accent-soft text-accent-dark'
                            : 'bg-[#f3f1eb] text-ink-muted'
                        }`}
                      >
                        {unread ? 'Unread' : 'Read'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Delivered{' '}
                      {formatAnnouncementDate(item.deliveredAt, {
                        time: true,
                      }) || '—'}
                    </p>
                  </div>

                  {unread && item.announcementId ? (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(item)}
                      disabled={Boolean(busyId)}
                      aria-busy={busy ? 'true' : undefined}
                      className="btn-dark btn-sm shrink-0"
                    >
                      {busy ? 'Marking…' : 'Mark as read'}
                    </button>
                  ) : item.readAt ? (
                    <p className="shrink-0 text-xs text-ink-muted">
                      Read{' '}
                      {formatAnnouncementDate(item.readAt, { time: true }) ||
                        '✓'}
                    </p>
                  ) : null}
                </div>

                {item.body ? (
                  <p className="mt-4 whitespace-pre-line break-words text-sm leading-6 text-ink-soft">
                    {item.body}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {nextCursor ? (
        <div className="mt-6">
          {loadMoreError ? (
            <p
              role="alert"
              className="mb-3 rounded-xl bg-[#fdf5f3] px-3.5 py-3 text-sm text-ink-soft"
            >
              {loadMoreError}
            </p>
          ) : null}
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore || Boolean(busyId)}
            aria-busy={loadingMore ? 'true' : undefined}
            className="btn-outline btn-sm"
          >
            {loadingMore ? 'Loading…' : 'Load more announcements'}
          </button>
        </div>
      ) : null}
    </div>
  );
}
