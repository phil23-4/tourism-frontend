import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  SAMPLE_TEMPLATE_PAYLOAD_TEXT,
  normalizeNotificationTemplatePreview,
  notificationTemplateErrorMessage,
  notificationTemplateStatusLabel,
  parseTemplatePayload,
} from '../../lib/notification-templates';

export default function TemplatePreviewPanel({ templateId }) {
  const router = useRouter();
  const [payloadText, setPayloadText] = useState(SAMPLE_TEMPLATE_PAYLOAD_TEXT);
  const [payloadError, setPayloadError] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();

    if (pending) return;

    const parsed = parseTemplatePayload(payloadText);

    if (!parsed.valid) {
      setPayloadError(parsed.errors.payload);
      setPreview(null);
      return;
    }

    setPayloadError('');
    setError('');
    setPending(true);

    try {
      const payload = await adminRequest(
        `/api/admin/notification-templates/${encodeURIComponent(
          templateId
        )}/preview`,
        { method: 'POST', body: { payload: parsed.value } }
      );

      if (
        !payload?.preview ||
        typeof payload.preview !== 'object' ||
        Array.isArray(payload.preview)
      ) {
        throw new Error(
          'The API returned an unexpected notification template preview response.'
        );
      }

      setPreview(normalizeNotificationTemplatePreview(payload.preview));
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setPreview(null);
      setError(
        notificationTemplateErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not preview that notification template. Please try again.'
        )
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="notification-template-preview-heading"
    >
      <div>
        <p className="admin-eyebrow">Preview</p>
        <h2
          id="notification-template-preview-heading"
          className="mt-1 text-lg font-semibold"
        >
          Render with a sample payload
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          Enter a JSON object to fill the template&apos;s {'{{variable}}'}{' '}
          placeholders. Previewing works for drafts, published and archived
          versions. The API escapes HTML placeholder values.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-4" noValidate>
        {error ? (
          <InlineMessage tone="error" className="mb-4">
            {error}
          </InlineMessage>
        ) : null}

        <FormField
          id="notification-template-preview-payload"
          label="Payload JSON"
          error={payloadError}
          hint="Leave blank to preview with an empty object. Array and scalar payloads are not supported."
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              name="preview-payload"
              rows={4}
              value={payloadText}
              onChange={(event) => setPayloadText(event.target.value)}
              className="admin-field font-mono text-[13px]"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>

        <div className="mt-4">
          <Button type="submit" variant="soft" loading={pending}>
            Preview template
          </Button>
        </div>
      </form>

      {preview ? (
        <div className="mt-6 space-y-4 border-t border-line-soft pt-5">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
            <span className="font-mono">{preview.key}</span>
            <span aria-hidden="true">·</span>
            <span>v{preview.version || '—'}</span>
            <span aria-hidden="true">·</span>
            <span>{notificationTemplateStatusLabel(preview.status)}</span>
          </div>

          <div>
            <p className="admin-eyebrow">Rendered subject</p>
            <p className="mt-1.5 break-words text-sm font-medium text-ink">
              {preview.subject || '— (no subject)'}
            </p>
          </div>

          <div>
            <p className="admin-eyebrow">Rendered text</p>
            <pre className="mt-1.5 max-h-[280px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-4 font-mono text-[13px] leading-[20px] text-ink">
              {preview.text || '—'}
            </pre>
          </div>

          <div>
            <p className="admin-eyebrow">Rendered HTML</p>
            {preview.html ? (
              <>
                <iframe
                  title={`Rendered HTML preview for ${preview.key || 'template'}`}
                  sandbox=""
                  srcDoc={preview.html}
                  className="mt-1.5 h-[360px] w-full rounded-xl border border-line-soft bg-white"
                />
                <details className="mt-2">
                  <summary className="cursor-pointer text-[13px] font-medium text-ink underline underline-offset-4">
                    View HTML source
                  </summary>
                  <pre className="mt-2 max-h-[280px] overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-4 font-mono text-[12px] leading-[18px] text-ink">
                    {preview.html}
                  </pre>
                </details>
                <p className="mt-2 text-[12px] leading-[18px] text-ink-muted">
                  The HTML is rendered in a sandboxed iframe with scripts
                  disabled. The source above is shown as escaped text.
                </p>
              </>
            ) : (
              <p className="mt-1.5 text-sm text-ink-muted">
                This template has no HTML body.
              </p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
