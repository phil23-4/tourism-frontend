import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Layout from '../../../components/common/Layout/layout';
import Seo from '../../../components/common/Seo';
import Spinner from '../../../components/common/Spinner';
import { clientRequest } from '../../../lib/client-request';
import { isObjectId } from '../../../lib/ids';
import { readSession } from '../../../lib/session';
import {
  SUPPORT_ACCESS_TOKEN_HEADER,
  SUPPORT_LIMITS,
  forgetSupportAccessToken,
  formatSupportDate,
  getSupportStorage,
  loadSupportAccessToken,
  readSupportTokenFromHash,
  saveSupportAccessToken,
  supportCategoryLabel,
  supportErrorDetails,
  supportStatusLabel,
  validateSupportReply,
} from '../../../lib/support';

export async function getServerSideProps({ params, req, res }) {
  // Private ticket content: never cache it or leak the ticket URL via Referer.
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  const ticketId = params?.ticketId;
  if (!isObjectId(ticketId)) return { notFound: true };

  const { user, accessToken, refreshToken } = readSession(req);
  const signedIn = Boolean(user && (accessToken || refreshToken));

  return { props: { ticketId, signedIn } };
}

const STATUS_TONES = {
  closed: 'border-[#e7c9c4] bg-[#fdf1ef] text-[#8a2c20]',
  resolved: 'border-[#cfe3d4] bg-[#f0f7f2] text-[#245c35]',
  open: 'border-[#cfe0e7] bg-[#f0f7fa] text-[#225366]',
  pending: 'border-[#e7dfc4] bg-[#fbf7ec] text-[#6b541a]',
  new: 'border-[#e3dfd7] bg-[#f7f6f2] text-ink-soft',
};

function statusTone(status) {
  return STATUS_TONES[status] || STATUS_TONES.new;
}

function badgeClass(tone) {
  return `inline-flex items-center rounded-full border px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] ${tone}`;
}

function channelLabel(channel) {
  if (!channel) return '';
  return `${channel.charAt(0).toUpperCase()}${channel.slice(1)}`;
}

function LoadState({ phase, details, ticketId, signedIn, onRetry }) {
  const signInHref = `/login?next=${encodeURIComponent(
    `/support/tickets/${ticketId}`
  )}`;
  const canRetry =
    phase === 'rate-limited' || phase === 'error' || phase === 'validation';
  const needsSignIn = phase === 'unauthorized' || (phase === 'not-found' && !signedIn);

  return (
    <div className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9">
      <p className="eyebrow">Support ticket</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">
        {details?.title || 'Something went wrong'}
      </h1>
      {details?.message ? (
        <p role="alert" className="mt-4 text-base leading-7 text-ink-soft">
          {details.message}
        </p>
      ) : null}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {canRetry ? (
          <button type="button" className="btn-dark" onClick={onRetry}>
            Try again
          </button>
        ) : null}
        {needsSignIn ? (
          <Link href={signInHref} className={canRetry ? 'btn-outline' : 'btn-dark'}>
            Sign in
          </Link>
        ) : null}
        <Link
          href="/support"
          className={
            canRetry || needsSignIn ? 'btn-outline' : 'btn-dark'
          }
        >
          Start a new request
        </Link>
      </div>
    </div>
  );
}

export default function SupportTicket({ ticketId, signedIn = false }) {
  const tokenRef = useRef(null);
  const [tokenReady, setTokenReady] = useState(false);
  const [phase, setPhase] = useState('loading');
  const [ticket, setTicket] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [reply, setReply] = useState('');
  const [replyStatus, setReplyStatus] = useState('idle');
  const [replyNotice, setReplyNotice] = useState(null);

  // Read the emailed #token fragment before it is stripped from the address
  // bar. The token is stored first, then history.replaceState removes the
  // fragment, so a refresh never has to depend on the URL.
  useEffect(() => {
    let token = null;

    if (typeof window !== 'undefined') {
      const fromFragment = readSupportTokenFromHash(window.location.hash);

      if (fromFragment) {
        saveSupportAccessToken(getSupportStorage(), ticketId, {
          accessToken: fromFragment,
        });
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${window.location.search}`
        );
        token = fromFragment;
      }

      if (!token) token = loadSupportAccessToken(getSupportStorage(), ticketId);
    }

    tokenRef.current = token;
    setTokenReady(true);
  }, [ticketId]);

  useEffect(() => {
    if (!tokenReady) return undefined;

    let active = true;
    setPhase('loading');
    setLoadError(null);

    const headers = tokenRef.current
      ? { [SUPPORT_ACCESS_TOKEN_HEADER]: tokenRef.current }
      : {};

    clientRequest(`/api/support/tickets/${ticketId}`, { headers })
      .then((payload) => {
        if (!active) return;
        if (!payload?.ticket) {
          throw new Error('The ticket response was incomplete.');
        }
        setTicket(payload.ticket);
        setPhase('ready');
      })
      .catch((error) => {
        if (!active) return;
        const details = supportErrorDetails(error);

        if (details.kind === 'not-found') {
          forgetSupportAccessToken(getSupportStorage(), ticketId);
          tokenRef.current = null;
        }

        setLoadError(details);
        setPhase(details.kind);
      });

    return () => {
      active = false;
    };
  }, [tokenReady, ticketId, reloadKey]);

  async function handleReply(event) {
    event.preventDefault();
    if (!ticket || ticket.status === 'closed' || replyStatus === 'sending') {
      return;
    }

    const input = validateSupportReply({ body: reply });

    if (!input.valid) {
      setReplyNotice({
        kind: 'error',
        message: input.errors.body,
        errors: input.errors,
      });
      return;
    }

    setReplyStatus('sending');
    setReplyNotice(null);

    const headers = tokenRef.current
      ? { [SUPPORT_ACCESS_TOKEN_HEADER]: tokenRef.current }
      : {};

    try {
      const payload = await clientRequest(
        `/api/support/tickets/${ticketId}/messages`,
        { method: 'POST', body: { body: input.value.body }, headers }
      );

      if (payload?.ticket) {
        setTicket(payload.ticket);
      } else {
        // The API includes the refreshed ticket on success; refetch if a
        // proxy ever drops it.
        setReloadKey((value) => value + 1);
      }
      setReply('');
      setReplyStatus('idle');
      setReplyNotice({
        kind: 'sent',
        message: 'Reply sent. The support team will see it on this ticket.',
      });
    } catch (error) {
      const details = supportErrorDetails(error);
      setReplyStatus('idle');

      if (details.kind === 'not-found') {
        forgetSupportAccessToken(getSupportStorage(), ticketId);
        tokenRef.current = null;
        setLoadError(details);
        setPhase('not-found');
        return;
      }

      if (details.kind === 'closed') {
        setTicket((current) =>
          current ? { ...current, status: 'closed' } : current
        );
      }

      setReplyNotice({
        kind: 'error',
        message: details.message,
        errors: error?.errors && typeof error.errors === 'object' ? error.errors : null,
      });
    }
  }

  const messages = Array.isArray(ticket?.messages) ? ticket.messages : [];
  const isClosed = ticket?.status === 'closed';

  return (
    <Layout>
      <Seo
        title={
          ticket?.reference
            ? `Support ticket ${ticket.reference}`
            : 'Your support ticket'
        }
        description="View the conversation on your Visit Zimbabwe support ticket and reply to the support team."
        path={`/support/tickets/${ticketId}`}
        noindex
      />

      <div className="mx-auto max-w-[80rem] px-5 pb-20 pt-[104px] sm:px-8 lg:px-12 lg:pb-24 lg:pt-[124px]">
        <div className="mx-auto max-w-3xl">
          {phase === 'loading' ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-12 flex items-center justify-center gap-3 rounded-3xl border border-[#ebe8e1] bg-white px-6 py-16 text-sm text-ink-muted"
            >
              <Spinner className="h-5 w-5 text-ink" />
              Loading your support ticket…
            </div>
          ) : phase !== 'ready' || !ticket ? (
            <LoadState
              phase={phase}
              details={loadError}
              ticketId={ticketId}
              signedIn={signedIn}
              onRetry={() => setReloadKey((value) => value + 1)}
            />
          ) : (
            <>
              <p className="eyebrow">Support ticket</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={badgeClass(statusTone(ticket.status))}>
                  {supportStatusLabel(ticket.status)}
                </span>
                {ticket.category ? (
                  <span className="inline-flex items-center rounded-full border border-[#e3dfd7] bg-white px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-soft">
                    {supportCategoryLabel(ticket.category)}
                  </span>
                ) : null}
              </div>

              <h1 className="display-sm mt-4 break-words">
                {ticket.subject || 'Support request'}
              </h1>
              <p className="mt-4 text-sm text-ink-muted">
                Reference{' '}
                <span className="font-medium text-ink">
                  {ticket.reference || ticket.id}
                </span>
              </p>

              <dl className="mt-8 grid gap-5 rounded-3xl bg-[#f7f6f2] p-6 sm:grid-cols-2 sm:p-7">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                    Requester
                  </dt>
                  <dd className="mt-1 text-sm text-ink">
                    {ticket.requester?.name || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                    Category
                  </dt>
                  <dd className="mt-1 text-sm text-ink">
                    {supportCategoryLabel(ticket.category)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                    Opened
                  </dt>
                  <dd className="mt-1 text-sm text-ink">
                    {formatSupportDate(ticket.createdAt) || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                    Last updated
                  </dt>
                  <dd className="mt-1 text-sm text-ink">
                    {formatSupportDate(ticket.updatedAt) || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                    Last message
                  </dt>
                  <dd className="mt-1 text-sm text-ink">
                    {formatSupportDate(ticket.lastMessageAt) || '—'}
                  </dd>
                </div>
              </dl>

              <section aria-labelledby="conversation-heading" className="mt-10">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2
                    id="conversation-heading"
                    className="text-xl font-semibold tracking-[-0.02em]"
                  >
                    Conversation
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {messages.length}{' '}
                    {messages.length === 1 ? 'message' : 'messages'}
                  </p>
                </div>

                {messages.length === 0 ? (
                  <p className="mt-4 rounded-3xl bg-[#f7f6f2] p-6 text-sm text-ink-muted">
                    There are no messages on this ticket yet.
                  </p>
                ) : (
                  <ol className="mt-4 space-y-4">
                    {messages.map((message) => {
                      const fromRequester = message.direction === 'inbound';
                      const meta = [
                        message.authorName,
                        channelLabel(message.channel),
                      ]
                        .filter(Boolean)
                        .join(' · ');

                      return (
                        <li
                          key={message.id}
                          className={`rounded-3xl border p-5 sm:p-6 ${
                            fromRequester
                              ? 'border-[#ebe8e1] bg-white'
                              : 'border-transparent bg-[#f7f6f2]'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                            <p className="text-sm font-semibold text-ink">
                              {fromRequester
                                ? 'You'
                                : 'Visit Zimbabwe support'}
                            </p>
                            <p className="text-xs text-ink-muted">
                              <time dateTime={message.createdAt || undefined}>
                                {formatSupportDate(message.createdAt)}
                              </time>
                            </p>
                          </div>
                          {meta ? (
                            <p className="mt-1 text-xs text-ink-muted">
                              {meta}
                            </p>
                          ) : null}
                          {message.subject ? (
                            <p className="mt-2 text-xs font-medium text-ink-soft">
                              {message.subject}
                            </p>
                          ) : null}
                          <p className="mt-2 whitespace-pre-wrap break-words text-[0.9375rem] leading-7 text-ink-soft">
                            {message.body}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              <section
                aria-labelledby="reply-heading"
                className="mt-10 rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
              >
                <h2
                  id="reply-heading"
                  className="text-xl font-semibold tracking-[-0.02em]"
                >
                  Add a reply
                </h2>

                {isClosed ? (
                  <p
                    role={replyNotice?.kind === 'error' ? 'alert' : 'status'}
                    className="mt-3 rounded-2xl bg-[#f7f6f2] px-4 py-3 text-sm leading-6 text-ink-soft"
                  >
                    {replyNotice?.kind === 'error'
                      ? replyNotice.message
                      : 'This support ticket has been closed, so it can no longer receive replies. Start a new support request if you still need help.'}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-ink-muted">
                    Replying reopens the ticket for the support team if it was
                    waiting or resolved.
                  </p>
                )}

                {!isClosed && replyNotice?.kind === 'error' ? (
                  <p
                    role="alert"
                    className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                  >
                    {replyNotice.message}
                  </p>
                ) : null}

                <form onSubmit={handleReply} noValidate className="mt-5">
                  <div>
                    <label htmlFor="reply" className="label">
                      Your message
                    </label>
                    <textarea
                      id="reply"
                      name="reply"
                      rows={5}
                      className={
                        replyNotice?.errors?.body
                          ? 'field border-red-400'
                          : 'field'
                      }
                      value={reply}
                      onChange={(event) => {
                        setReply(event.target.value);
                        if (replyNotice) setReplyNotice(null);
                      }}
                      maxLength={SUPPORT_LIMITS.replyMax}
                      required
                      disabled={isClosed || replyStatus === 'sending'}
                      aria-invalid={Boolean(replyNotice?.errors?.body)}
                      aria-describedby={
                        replyNotice?.errors?.body ? 'reply-help reply-error' : 'reply-help'
                      }
                    />
                    <p id="reply-help" className="mt-1.5 text-xs text-ink-muted">
                      Add details or answer a question. Up to 50,000
                      characters.
                    </p>
                    {replyNotice?.errors?.body ? (
                      <p
                        id="reply-error"
                        className="mt-1.5 text-sm text-red-600"
                      >
                        {replyNotice.errors.body}
                      </p>
                    ) : null}
                  </div>

                  {!isClosed && replyNotice?.kind === 'sent' ? (
                    <p
                      role="status"
                      className="mt-4 text-sm text-accent"
                    >
                      {replyNotice.message}
                    </p>
                  ) : null}

                  <button
                    type="submit"
                    className="btn-dark mt-5 w-full sm:w-auto"
                    disabled={isClosed || replyStatus === 'sending'}
                    aria-busy={replyStatus === 'sending'}
                  >
                    {replyStatus === 'sending' ? 'Sending…' : 'Send reply'}
                  </button>

                  {isClosed ? (
                    <div className="mt-5">
                      <Link href="/support" className="btn-outline">
                        Start a new request
                      </Link>
                    </div>
                  ) : null}
                </form>
              </section>

              {signedIn && !isClosed ? (
                <p className="mt-6 text-xs leading-5 text-ink-muted">
                  You are signed in, so this ticket is linked to your account.
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
