import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import {
  DEFAULT_SHARE_EXPIRY_DAYS,
  MAX_SHARE_EXPIRY_DAYS,
  buildPublicInvoiceUrl,
  createIdempotencyKey,
  formatInvoiceDate,
  shareLinkState,
  validateShareLinkInput,
} from '../../lib/invoices';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

const STATE_LABELS = {
  active: 'Active',
  expired: 'Expired',
  revoked: 'Revoked',
};

const STATE_CLASSES = {
  active: 'bg-accent-soft text-accent-dark',
  expired: 'bg-[#f3f1eb] text-ink-soft',
  revoked: 'bg-[#fdf0ed] text-[#8f2d1e]',
};

export default function InvoiceShareLinks({ invoiceId }) {
  const router = useRouter();
  const [links, setLinks] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [expiresInDays, setExpiresInDays] = useState(
    String(DEFAULT_SHARE_EXPIRY_DAYS)
  );
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  // The one-time token lives only in this state. It is dropped as soon as the
  // user creates another link, revokes this one or leaves the page.
  const [newLink, setNewLink] = useState(null);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoadState('loading');
      setLoadError('');

      try {
        const payload = await clientRequest(
          `/api/account/invoices/${encodeURIComponent(
            invoiceId
          )}/share-links`
        );

        if (!active) return;

        // A list response must never carry the token. Strip it defensively so
        // even a future API change cannot put it back into list state.
        const results = Array.isArray(payload?.results) ? payload.results : [];
        setLinks(
          results.map((link) => {
            if (!link || typeof link !== 'object') return link;
            const copy = { ...link };
            delete copy.token;
            return copy;
          })
        );
        setLoadState('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              `/account/invoices/${invoiceId}`,
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setLoadError(
          requestError?.message ||
            'We could not load the share links for this invoice.'
        );
        setLoadState('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [invoiceId, reloadKey, router]);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  async function handleCreate(event) {
    event.preventDefault();
    if (creating) return;

    setActionError('');
    setNotice('');

    const input = validateShareLinkInput({ expiresInDays });
    if (!input.valid) {
      setActionError(
        Object.values(input.errors)[0] || 'Check the link expiry.'
      );
      return;
    }

    setCreating(true);
    setNewLink(null);
    setCopied(false);

    try {
      const payload = await clientRequest(
        `/api/account/invoices/${encodeURIComponent(invoiceId)}/share-links`,
        {
          method: 'POST',
          body: { expiresInDays: input.value.expiresInDays },
          headers: { 'Idempotency-Key': createIdempotencyKey() },
        }
      );

      const shareLink = payload?.shareLink;

      if (!shareLink?.token || !shareLink?.id) {
        throw Object.assign(
          new Error('We could not create the share link. Please try again.'),
          { status: 502 }
        );
      }

      // Keep the token out of the list state entirely; the created metadata
      // (everything except the token) is safe to merge into the list.
      const { token, ...createdLink } = shareLink;
      const url = buildPublicInvoiceUrl(token, window.location.origin);

      setNewLink({
        linkId: createdLink.id,
        url,
        expiresAt: createdLink.expiresAt || null,
      });
      setLinks((current) => [
        createdLink,
        ...current.filter((item) => item.id !== createdLink.id),
      ]);
      setLoadState('ready');
      setNotice('Share link created. Copy it now — it will not be shown again.');
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath(
            `/account/invoices/${invoiceId}`,
            sessionNoticeFromError(requestError)
          )
        );
        return;
      }

      setActionError(
        requestError?.message ||
          'We could not create the share link. Please try again.'
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleCopy() {
    if (!newLink?.url) return;

    try {
      if (!navigator?.clipboard?.writeText) {
        throw new Error('Clipboard is unavailable');
      }
      await navigator.clipboard.writeText(newLink.url);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 3000);
    } catch (error) {
      setCopied(false);
      setActionError(
        'We could not copy the link automatically. Select the link and copy it manually.'
      );
    }
  }

  async function handleRevoke(link) {
    if (!link?.id || revokingId) return;

    const confirmed =
      typeof window !== 'undefined' &&
      window.confirm(
        'Revoke this share link? Anyone who has the link will no longer be able to view the invoice.'
      );
    if (!confirmed) return;

    setActionError('');
    setNotice('');
    setRevokingId(link.id);

    try {
      await clientRequest(
        `/api/account/invoices/${encodeURIComponent(
          invoiceId
        )}/share-links/${encodeURIComponent(link.id)}`,
        { method: 'DELETE' }
      );

      if (newLink?.linkId === link.id) setNewLink(null);
      setNotice('Share link revoked.');
      // The revoke endpoint returns no content, so reload the list to pick up
      // the server's revokedAt / active state.
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath(
            `/account/invoices/${invoiceId}`,
            sessionNoticeFromError(requestError)
          )
        );
        return;
      }

      setActionError(
        requestError?.message ||
          'We could not revoke that share link. Please try again.'
      );

      if (requestError?.status === 404) {
        setReloadKey((key) => key + 1);
      }
    } finally {
      setRevokingId('');
    }
  }

  return (
    <section
      aria-labelledby="invoice-share-links-heading"
      className="mt-8 print:hidden"
    >
      <div className="rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
        <p className="eyebrow">Share</p>
        <h2
          id="invoice-share-links-heading"
          className="mt-2 text-xl font-semibold tracking-[-0.02em] sm:text-2xl"
        >
          Share this invoice
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
          Create a private link that lets someone view this invoice without
          signing in. It shows the invoice snapshot, but not your billing email.
          You can revoke the link at any time.
        </p>

        <form
          onSubmit={handleCreate}
          className="mt-6 flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="invoice-share-expiry"
              className="block text-sm font-medium text-ink"
            >
              Link expires in (days)
            </label>
            <input
              id="invoice-share-expiry"
              type="number"
              min="1"
              max={MAX_SHARE_EXPIRY_DAYS}
              step="1"
              inputMode="numeric"
              value={expiresInDays}
              onChange={(event) => setExpiresInDays(event.target.value)}
              className="field mt-1.5 w-32"
            />
          </div>
          <button
            type="submit"
            className="btn-dark btn-sm"
            disabled={creating}
            aria-busy={creating ? 'true' : undefined}
          >
            {creating ? 'Creating link…' : 'Create share link'}
          </button>
        </form>
        <p className="mt-2 text-xs text-ink-muted">
          Links can be valid for 1 to {MAX_SHARE_EXPIRY_DAYS} days. The default
          is {DEFAULT_SHARE_EXPIRY_DAYS} days.
        </p>

        {actionError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            {actionError}
          </p>
        ) : null}

        {notice ? (
          <p
            role="status"
            className="mt-4 rounded-xl bg-accent-soft px-3.5 py-3 text-sm text-accent-dark"
          >
            {notice}
          </p>
        ) : null}

        {newLink ? (
          <div className="mt-5 rounded-2xl border border-[#b9d8c5] bg-accent-soft p-4 sm:p-5">
            <p className="text-sm font-semibold leading-6 text-accent-dark">
              Copy this link now. For your security it will not be shown again.
            </p>
            <label
              htmlFor="new-invoice-share-link"
              className="mt-3 block text-xs font-semibold uppercase tracking-[0.13em] text-accent-dark"
            >
              Shareable invoice link
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="new-invoice-share-link"
                readOnly
                value={newLink.url}
                onFocus={(event) => event.currentTarget.select()}
                aria-describedby="new-invoice-share-link-help"
                className="field min-w-0 flex-1 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="btn-dark btn-sm shrink-0"
              >
                {copied ? 'Copied' : 'Copy link'}
              </button>
            </div>
            <p
              id="new-invoice-share-link-help"
              className="mt-2 text-xs leading-5 text-accent-dark"
            >
              Expires{' '}
              {formatInvoiceDate(newLink.expiresAt, { time: true }) || '—'}.
              Anyone with this link can view the invoice until it expires or is
              revoked.
            </p>
          </div>
        ) : null}

        <div className="mt-8" aria-busy={loadState === 'loading' ? 'true' : undefined}>
          <h3 className="text-base font-semibold tracking-[-0.01em]">
            Existing links
          </h3>

          {loadState === 'loading' && links.length === 0 ? (
            <div role="status" aria-live="polite" className="mt-3 space-y-3">
              <p className="sr-only">Loading share links…</p>
              <div className="h-20 animate-pulse rounded-2xl bg-[#f7f6f2]" />
              <div className="h-20 animate-pulse rounded-2xl bg-[#f7f6f2]" />
            </div>
          ) : null}

          {loadState === 'error' ? (
            <div
              role="alert"
              className="mt-3 rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-4"
            >
              <p className="text-sm leading-6 text-ink-soft">{loadError}</p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="btn-dark btn-sm mt-3"
              >
                Try again
              </button>
            </div>
          ) : null}

          {loadState !== 'error' &&
          links.length === 0 &&
          loadState !== 'loading' ? (
            <p className="mt-3 text-sm text-ink-muted">
              No share links yet. Create one above to let someone view this
              invoice without signing in.
            </p>
          ) : null}

          {loadState !== 'error' && links.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {links.map((link) => {
                const state = shareLinkState(link);
                const revoking = revokingId === link.id;

                return (
                  <li
                    key={link.id}
                    className="rounded-2xl border border-[#ebe8e1] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] ${
                            STATE_CLASSES[state] || STATE_CLASSES.expired
                          }`}
                        >
                          {STATE_LABELS[state] || 'Link'}
                        </span>

                        <dl className="mt-2 space-y-1 text-sm text-ink-soft">
                          <div className="flex flex-wrap gap-x-2">
                            <dt className="text-ink-muted">Created</dt>
                            <dd>
                              {formatInvoiceDate(link.createdAt, {
                                time: true,
                              }) || '—'}
                            </dd>
                          </div>
                          <div className="flex flex-wrap gap-x-2">
                            <dt className="text-ink-muted">Expires</dt>
                            <dd>
                              {formatInvoiceDate(link.expiresAt, {
                                time: true,
                              }) || '—'}
                            </dd>
                          </div>
                          {link.revokedAt ? (
                            <div className="flex flex-wrap gap-x-2">
                              <dt className="text-ink-muted">Revoked</dt>
                              <dd>
                                {formatInvoiceDate(link.revokedAt, {
                                  time: true,
                                }) || '—'}
                              </dd>
                            </div>
                          ) : null}
                        </dl>
                      </div>

                      {state === 'active' ? (
                        <button
                          type="button"
                          onClick={() => handleRevoke(link)}
                          disabled={revoking}
                          aria-busy={revoking ? 'true' : undefined}
                          className="btn-outline btn-sm shrink-0"
                        >
                          {revoking ? 'Revoking…' : 'Revoke'}
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
