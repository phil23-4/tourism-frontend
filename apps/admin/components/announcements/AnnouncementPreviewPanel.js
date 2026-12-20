import { useState } from 'react';
import { useRouter } from 'next/router';
import { Badge, Button, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  announcementErrorMessage,
  marketingOptInNotice,
  normalizeAnnouncementPreview,
} from '../../lib/announcements-admin';

function previewSourceLabel(rendered) {
  const parts = [];

  if (rendered.source) parts.push(`Source: ${rendered.source}`);
  if (rendered.version !== null && rendered.version !== undefined) {
    parts.push(`version ${rendered.version}`);
  }

  return parts.join(' · ');
}

export default function AnnouncementPreviewPanel({ announcementId }) {
  const router = useRouter();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPreview = async () => {
    if (loading || !announcementId) return;

    setLoading(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/announcements/${encodeURIComponent(
          announcementId
        )}/preview`
      );

      if (!payload?.preview) {
        throw new Error(
          'The API returned an unexpected announcement preview response.'
        );
      }

      setPreview(normalizeAnnouncementPreview(payload.preview));
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setError(
        announcementErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not load the announcement preview. Please try again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const rendered = preview?.rendered;

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="announcement-preview-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">Audience check</p>
          <h2
            id="announcement-preview-heading"
            className="mt-1 text-lg font-semibold"
          >
            Preview and recipient estimate
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
            The preview counts only users who have opted in to marketing
            notifications and shows how the saved draft renders as an email.
            Save any edits before refreshing it.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={loadPreview}
          loading={loading}
        >
          {preview ? 'Refresh preview' : 'Preview audience and email'}
        </Button>
      </div>

      {!preview ? (
        <InlineMessage tone="info" className="mt-4">
          Only users who have opted in to marketing notifications will receive
          this announcement. Load the preview to see the estimated audience
          before sending.
        </InlineMessage>
      ) : null}

      {error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      {preview ? (
        <div className="mt-5 space-y-6">
          <div className="rounded-2xl border border-line-soft bg-surface-raised p-4 sm:p-5">
            <InlineMessage tone="warning">
              {marketingOptInNotice(preview.estimatedRecipients)}
            </InlineMessage>
            <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
              <div>
                <p className="admin-eyebrow">Estimated recipients</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums text-ink">
                  {preview.estimatedRecipients}
                </p>
              </div>
              <p className="max-w-xl text-[13px] leading-[18px] text-ink-muted">
                Users must match the saved audience and have marketing
                notifications switched on. The final count can change if a
                user updates their preference before the worker runs.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-base font-semibold text-ink">
              Sample recipients
            </h3>
            {preview.sampleRecipients.length ? (
              <>
                <ul className="mt-3 divide-y divide-line-soft rounded-2xl border border-line-soft">
                  {preview.sampleRecipients.map((recipient) => (
                    <li
                      key={recipient.id || recipient.email}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-ink">
                          {recipient.username || 'Unnamed user'}
                        </p>
                        <p className="break-all text-[13px] leading-[18px] text-ink-muted">
                          {recipient.email || recipient.id || 'No email'}
                        </p>
                      </div>
                      {recipient.role ? (
                        <Badge tone="neutral">{recipient.role}</Badge>
                      ) : null}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[12px] leading-[18px] text-ink-muted">
                  Up to five of the earliest matching users are shown. Every
                  recipient must still have marketing notifications opted in.
                </p>
              </>
            ) : (
              <p className="mt-2 rounded-2xl border border-dashed border-line-strong bg-surface-raised p-4 text-sm leading-[22px] text-ink-muted">
                No subscribed users match this audience, so this announcement
                would send to nobody.
              </p>
            )}
          </div>

          <div>
            <h3 className="text-base font-semibold text-ink">
              Rendered email
            </h3>
            <dl className="mt-3 grid gap-4 rounded-2xl border border-line-soft p-4 sm:grid-cols-[160px_minmax(0,1fr)]">
              <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                Subject
              </dt>
              <dd className="break-words text-sm text-ink">
                {rendered.subject || 'No subject'}
              </dd>
            </dl>

            <p className="mt-4 text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
              Plain text
            </p>
            <pre className="mt-2 max-h-[360px] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-line-soft bg-surface-raised p-4 font-sans text-[13px] leading-[20px] text-ink-soft">
              {rendered.text || 'No plain-text version was rendered.'}
            </pre>

            {rendered.html ? (
              <>
                <p className="mt-4 text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                  HTML preview (sandboxed, scripts disabled)
                </p>
                <iframe
                  title="Rendered HTML email preview"
                  srcDoc={rendered.html}
                  sandbox=""
                  referrerPolicy="no-referrer"
                  className="mt-2 h-[420px] w-full rounded-2xl border border-line-soft bg-white"
                />
              </>
            ) : (
              <p className="mt-4 text-[13px] leading-[18px] text-ink-muted">
                This template has no HTML version; only the plain text above
                will be sent.
              </p>
            )}

            {previewSourceLabel(rendered) ? (
              <p className="mt-3 text-[12px] leading-[18px] text-ink-muted">
                {previewSourceLabel(rendered)}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
