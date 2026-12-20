import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../components/AdminShell';
import SupportReplyForm from '../../components/support/SupportReplyForm';
import SupportWorkflowPanel from '../../components/support/SupportWorkflowPanel';
import SupportStatusBadge, {
  SupportPriorityBadge,
} from '../../components/support/SupportBadges';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  InlineMessage,
  Pagination,
  Skeleton,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import { hasPermission } from '../../lib/permissions';
import { isObjectId, shortId } from '../../lib/recovery';
import {
  SUPPORT_MESSAGE_PAGE_SIZE,
  formatSupportDateTime,
  isSupportReloadError,
  supportCategoryLabel,
  supportChannelLabel,
  supportDirectionLabel,
  supportErrorMessage,
  supportMessageAuthorName,
  supportMessageTime,
  supportPersonLabel,
  supportRelationId,
  supportRequester,
  supportSourceLabel,
  supportTicketReference,
  supportVisibilityLabel,
} from '../../lib/support';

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

function DetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Loading support ticket…</p>
      <div className="admin-panel p-6 sm:p-8">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-4 h-5 w-2/3" />
        <Skeleton className="mt-3 h-4 w-1/2" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="admin-panel space-y-3 p-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
        <div className="admin-panel space-y-3 p-6">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
    </div>
  );
}

export async function getServerSideProps(context) {
  const ticketId = String(context.params?.ticketId || '');

  if (!isObjectId(ticketId)) {
    return { notFound: true };
  }

  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return { props: { ...guard.props, ticketId } };
}

export default function SupportTicketDetailPage({ admin, ticketId }) {
  const router = useRouter();
  const canReply = hasPermission(admin, 'support.reply');
  const canManage = hasPermission(admin, 'support.manage');
  const [ticket, setTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagePage, setMessagePage] = useState(1);
  const [messageTotalPages, setMessageTotalPages] = useState(0);
  const [messageTotalResults, setMessageTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [assignees, setAssignees] = useState([]);
  const [assigneesUnavailable, setAssigneesUnavailable] = useState(false);
  const jumpToLastRef = useRef(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        messagesPage: String(messagePage),
        messagesLimit: String(SUPPORT_MESSAGE_PAGE_SIZE),
      });

      try {
        const payload = await adminRequest(
          `/api/admin/support-tickets/${encodeURIComponent(
            ticketId
          )}?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (
          !payload?.ticket ||
          !payload?.messages ||
          !Array.isArray(payload.messages.results)
        ) {
          throw new Error(
            'The API returned an unexpected support ticket response.'
          );
        }

        const nextTotalPages = Math.max(
          0,
          Number(payload.messages.totalPages) || 0
        );

        setTicket(payload.ticket);
        setMessages(payload.messages.results);
        setMessageTotalPages(nextTotalPages);
        setMessageTotalResults(
          Math.max(0, Number(payload.messages.totalResults) || 0)
        );

        if (messagePage > Math.max(1, nextTotalPages) && messagePage > 1) {
          setMessagePage(Math.max(1, nextTotalPages));
          return;
        }

        if (jumpToLastRef.current) {
          jumpToLastRef.current = false;

          if (nextTotalPages > messagePage) {
            setMessagePage(nextTotalPages);
            return;
          }
        }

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
            'We could not load that support ticket. Please try again.'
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
  }, [ticketId, messagePage, reloadKey, router]);

  useEffect(() => {
    if (!canManage) return undefined;

    let active = true;
    const controller = new AbortController();

    async function loadAssignees() {
      try {
        const payload = await adminRequest(
          '/api/admin/support-tickets/assignees',
          { signal: controller.signal }
        );

        if (!active) return;

        setAssignees(Array.isArray(payload?.assignees) ? payload.assignees : []);
        setAssigneesUnavailable(payload?.unavailable === true);
      } catch (assigneeError) {
        if (!active || assigneeError?.name === 'AbortError') return;

        if (assigneeError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setAssignees([]);
        setAssigneesUnavailable(true);
      }
    }

    loadAssignees();

    return () => {
      active = false;
      controller.abort();
    };
  }, [canManage, router]);

  const handleReplySuccess = () => {
    setFeedback({
      tone: 'success',
      text: 'Reply sent. The thread was refreshed and the ticket is pending.',
    });
    jumpToLastRef.current = true;
    setReloadKey((key) => key + 1);
  };

  const handleActionSuccess = (message) => {
    setFeedback({ tone: 'success', text: message });
    setReloadKey((key) => key + 1);
  };

  const handleActionError = (actionError, fallback) => {
    if (actionError?.status === 401) {
      router.replace('/signin');
      return;
    }

    setFeedback({
      tone: 'error',
      text: supportErrorMessage(
        actionError,
        fallback || 'We could not complete that request. Please try again.'
      ),
    });

    if (isSupportReloadError(actionError)) {
      setReloadKey((key) => key + 1);
    }
  };

  if (!ticket) {
    if (status === 'loading') {
      return (
        <AdminShell
          admin={admin}
          title="Support ticket"
          description="Conversation, requester context and workflow for this support request."
        >
          <DetailSkeleton />
        </AdminShell>
      );
    }

    return (
      <AdminShell
        admin={admin}
        title="Support ticket"
        description="Conversation, requester context and workflow for this support request."
      >
        <ErrorState
          title={error || 'We could not load that support ticket.'}
          description="The ticket may have been removed, or the support service may be unavailable."
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/support"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to support tickets
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const reference = supportTicketReference(ticket);
  const requester = supportRequester(ticket);
  const assigneeId = supportRelationId(ticket.assignee);
  const assigneeName = supportPersonLabel(
    ticket.assignee,
    assigneeId ? `User ${shortId(assigneeId)}` : 'Unassigned'
  );
  const userId = supportRelationId(ticket.user);
  const bookingId = supportRelationId(ticket.booking);
  const tourId = supportRelationId(ticket.tour);
  const closed = ticket.status === 'closed';
  const refreshing = status === 'loading';
  const booking = ticket.booking && typeof ticket.booking === 'object' ? ticket.booking : null;
  const bookingPrice =
    booking && Number.isFinite(Number(booking.totalPriceMinor))
      ? `${(Number(booking.totalPriceMinor) / 100).toFixed(2)} ${
          booking.currency || ''
        }`.trim()
      : '';
  const tour = ticket.tour && typeof ticket.tour === 'object' ? ticket.tour : null;

  return (
    <AdminShell
      admin={admin}
      title="Support ticket"
      description="Conversation, requester context and workflow for this support request."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={refreshing}
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/support"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Back to support tickets
        </Link>
        {refreshing ? (
          <p role="status" aria-live="polite" className="text-[13px] text-ink-muted">
            Refreshing ticket…
          </p>
        ) : null}
      </div>

      {feedback ? (
        <InlineMessage tone={feedback.tone} className="mt-4">
          {feedback.text}
        </InlineMessage>
      ) : null}

      {status === 'error' && error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      <section className="admin-panel mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="admin-eyebrow">Support ticket · {reference}</p>
            <h2 className="mt-2 break-words text-xl font-semibold leading-snug sm:text-2xl">
              {ticket.subject || 'Support request'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SupportStatusBadge status={ticket.status} />
            <SupportPriorityBadge priority={ticket.priority} />
            <Badge tone="neutral">
              {supportCategoryLabel(ticket.category)}
            </Badge>
          </div>
        </div>
        <p className="mt-3 text-[13px] leading-[18px] text-ink-muted">
          Source: {supportSourceLabel(ticket.source)}
          {ticket.createdAt
            ? ` · Opened ${formatSupportDateTime(ticket.createdAt)}`
            : ''}
          {ticket.updatedAt
            ? ` · Updated ${formatSupportDateTime(ticket.updatedAt)}`
            : ''}
        </p>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 xl:order-1">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Conversation</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  {messageTotalResults}{' '}
                  {messageTotalResults === 1 ? 'message' : 'messages'} · oldest
                  first. Internal notes are only visible in the admin.
                </p>
              </div>
            </div>

            {messageTotalPages > 1 ? (
              <Pagination
                className="mt-4"
                currentPage={messagePage}
                totalPages={messageTotalPages}
                disabled={refreshing}
                onPageChange={(nextPage) => {
                  setFeedback(null);
                  setMessagePage(nextPage);
                }}
              />
            ) : null}

            {messages.length === 0 ? (
              <EmptyState
                variant="inline"
                className="mt-4"
                title="No messages on this page."
                description="Replies and requester messages will appear here."
              />
            ) : (
              <ol className="mt-4 space-y-4">
                {messages.map((message, index) => {
                  const internal =
                    message.visibility === 'internal' ||
                    message.direction === 'internal';
                  const time = supportMessageTime(message);
                  const notification =
                    message.notification &&
                    typeof message.notification === 'object'
                      ? message.notification
                      : null;

                  return (
                    <li key={message.id || index}>
                      <article
                        className={`rounded-2xl border p-4 ${
                          internal
                            ? 'border-warning/40 bg-warning-soft'
                            : 'border-line-soft bg-surface-raised'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              tone={
                                message.direction === 'outbound'
                                  ? 'positive'
                                  : message.direction === 'internal'
                                    ? 'warning'
                                    : 'neutral'
                              }
                            >
                              {supportDirectionLabel(message.direction)}
                            </Badge>
                            <span className="text-[13px] font-medium leading-[18px] text-ink">
                              {supportMessageAuthorName(message)}
                            </span>
                            <span className="text-[12px] leading-[16px] text-ink-muted">
                              {supportChannelLabel(message.channel)}
                            </span>
                            {message.visibility === 'internal' ? (
                              <Badge tone="warning">
                                {supportVisibilityLabel(message.visibility)}
                              </Badge>
                            ) : null}
                          </div>
                          <time
                            className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted"
                            dateTime={time || undefined}
                          >
                            {formatSupportDateTime(time) || 'Time not provided'}
                          </time>
                        </div>

                        {internal ? (
                          <p className="mt-3 text-[12px] font-medium leading-[18px] text-warning">
                            Internal only — not visible to the requester.
                          </p>
                        ) : null}

                        {message.subject ? (
                          <p className="mt-3 break-words text-[13px] font-medium leading-[18px] text-ink">
                            Subject: {message.subject}
                          </p>
                        ) : null}

                        {message.from || message.to ? (
                          <p className="mt-1 break-all text-[12px] leading-[18px] text-ink-muted">
                            From {message.from || '—'} · To{' '}
                            {message.to || '—'}
                          </p>
                        ) : null}

                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-[22px] text-ink-soft">
                          {message.body || ''}
                        </p>

                        {notification ? (
                          <p className="mt-3 text-[12px] leading-[16px] text-ink-muted">
                            Email delivery: {notification.status || 'unknown'}
                            {notification.channel
                              ? ` · ${notification.channel}`
                              : ''}
                            {notification.recipient
                              ? ` · ${notification.recipient}`
                              : ''}
                          </p>
                        ) : null}
                      </article>
                    </li>
                  );
                })}
              </ol>
            )}

            {messageTotalPages > 1 ? (
              <Pagination
                className="mt-4"
                currentPage={messagePage}
                totalPages={messageTotalPages}
                disabled={refreshing}
                onPageChange={(nextPage) => {
                  setFeedback(null);
                  setMessagePage(nextPage);
                }}
              />
            ) : null}
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Reply to requester</h2>

            {canReply ? (
              <>
                {closed ? (
                  <InlineMessage tone="warning" className="mt-3">
                    This ticket is closed. Reopen it from the workflow controls
                    before replying.
                  </InlineMessage>
                ) : (
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    Sending a reply emails the requester and moves the ticket to
                    pending.
                  </p>
                )}
                <SupportReplyForm
                  ticketId={ticketId}
                  ticketSubject={ticket.subject || ''}
                  closed={closed}
                  onReplied={handleReplySuccess}
                  onError={(replyError) =>
                    handleActionError(
                      replyError,
                      'We could not send that reply. Please try again.'
                    )
                  }
                />
              </>
            ) : (
              <InlineMessage tone="info" className="mt-3">
                Your role does not include support.reply, so replies are
                disabled.
              </InlineMessage>
            )}
          </section>
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Ticket details</h2>
            <dl className="mt-4 grid gap-4">
              <DetailItem label="Assignee">
                {assigneeId ? (
                  <Link
                    href={`/people/${encodeURIComponent(assigneeId)}`}
                    className="font-medium underline underline-offset-4"
                  >
                    {assigneeName || 'Team member'}
                  </Link>
                ) : (
                  'Unassigned'
                )}
              </DetailItem>
              <DetailItem label="Category">
                {supportCategoryLabel(ticket.category)}
              </DetailItem>
              <DetailItem label="Source">
                {supportSourceLabel(ticket.source)}
              </DetailItem>
              <DetailItem label="Created">
                {formatSupportDateTime(ticket.createdAt) || '—'}
              </DetailItem>
              <DetailItem label="Updated">
                {formatSupportDateTime(ticket.updatedAt) || '—'}
              </DetailItem>
              <DetailItem label="Last message">
                {formatSupportDateTime(ticket.lastMessageAt) || '—'}
              </DetailItem>
              <DetailItem label="First response">
                {formatSupportDateTime(ticket.firstResponseAt) || '—'}
              </DetailItem>
              <DetailItem label="Resolved">
                {formatSupportDateTime(ticket.resolvedAt) || '—'}
              </DetailItem>
              <DetailItem label="Closed">
                {formatSupportDateTime(ticket.closedAt) || '—'}
              </DetailItem>
            </dl>

            {Array.isArray(ticket.tags) && ticket.tags.length > 0 ? (
              <div className="mt-4">
                <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                  Tags
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ticket.tags.map((tag) => (
                    <Badge key={tag} tone="neutral">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Requester</h2>
            <dl className="mt-4 grid gap-4">
              <DetailItem label="Name">{requester.name || '—'}</DetailItem>
              <DetailItem label="Email">
                {requester.email ? (
                  <a
                    href={`mailto:${requester.email}`}
                    className="break-all font-medium underline underline-offset-4"
                  >
                    {requester.email}
                  </a>
                ) : (
                  '—'
                )}
              </DetailItem>
              <DetailItem label="Phone">
                {requester.phone ? (
                  <a
                    href={`tel:${requester.phone}`}
                    className="font-medium underline underline-offset-4"
                  >
                    {requester.phone}
                  </a>
                ) : (
                  '—'
                )}
              </DetailItem>
            </dl>
          </section>

          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Linked records</h2>

            {userId || bookingId || tourId ? (
              <ul className="mt-4 space-y-4">
                {userId ? (
                  <li>
                    <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                      User
                    </p>
                    <Link
                      href={`/people/${encodeURIComponent(userId)}`}
                      className="mt-1 inline-block text-sm font-medium underline underline-offset-4"
                    >
                      {supportPersonLabel(ticket.user, `User ${shortId(userId)}`)}
                    </Link>
                    {ticket.user &&
                    typeof ticket.user === 'object' &&
                    ticket.user.email ? (
                      <p className="mt-1 break-all text-[13px] leading-[18px] text-ink-muted">
                        {ticket.user.email}
                      </p>
                    ) : null}
                  </li>
                ) : null}

                {bookingId ? (
                  <li>
                    <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                      Booking
                    </p>
                    <Link
                      href={`/bookings/${encodeURIComponent(bookingId)}`}
                      className="mt-1 inline-block text-sm font-medium underline underline-offset-4"
                    >
                      Booking {shortId(bookingId)}
                    </Link>
                    {booking ? (
                      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                        {[
                          booking.status,
                          booking.paymentStatus,
                          booking.departureDate
                            ? `Departs ${formatSupportDateTime(
                                booking.departureDate
                              )}`
                            : '',
                          bookingPrice,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Linked booking'}
                      </p>
                    ) : null}
                  </li>
                ) : null}

                {tourId ? (
                  <li>
                    <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                      Tour
                    </p>
                    <Link
                      href={`/content/tours/${encodeURIComponent(tourId)}`}
                      className="mt-1 inline-block text-sm font-medium underline underline-offset-4"
                    >
                      {supportPersonLabel(ticket.tour, `Tour ${shortId(tourId)}`)}
                    </Link>
                    {tour?.slug ? (
                      <p className="mt-1 break-all text-[13px] leading-[18px] text-ink-muted">
                        {tour.slug}
                      </p>
                    ) : null}
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-3 text-sm leading-[22px] text-ink-muted">
                No linked user, booking or tour.
              </p>
            )}
          </section>

          {canManage ? (
            <SupportWorkflowPanel
              ticket={ticket}
              admin={admin}
              assignees={assignees}
              assigneesUnavailable={assigneesUnavailable}
              busy={refreshing}
              onChanged={handleActionSuccess}
              onError={handleActionError}
            />
          ) : (
            <section className="admin-panel p-5">
              <h2 className="text-base font-semibold">Ticket workflow</h2>
              <p className="mt-2 text-sm leading-[22px] text-ink-muted">
                Your role does not include support.manage, so status, priority
                and assignee changes are disabled.
              </p>
            </section>
          )}
        </aside>
      </div>
    </AdminShell>
  );
}
