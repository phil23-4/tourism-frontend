import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Button, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  SAMPLE_TEMPLATE_PAYLOAD_TEXT,
  normalizeQueuedNotification,
  notificationTemplateErrorMessage,
  parseTemplatePayload,
  validateNotificationTemplateResend,
} from '../../lib/notification-templates';

export default function TemplateResendPanel({ templateId, channel }) {
  const router = useRouter();
  const [recipient, setRecipient] = useState('');
  const [payloadText, setPayloadText] = useState(SAMPLE_TEMPLATE_PAYLOAD_TEXT);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [queued, setQueued] = useState(null);

  const updateRecipient = (value) => {
    setRecipient(value);
    setErrors((current) => {
      if (!current.recipient) return current;
      const next = { ...current };
      delete next.recipient;
      return next;
    });
    setError('');
  };

  const updatePayload = (value) => {
    setPayloadText(value);
    setErrors((current) => {
      if (!current.payload) return current;
      const next = { ...current };
      delete next.payload;
      return next;
    });
    setError('');
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (pending) return;

    const parsed = parseTemplatePayload(payloadText);
    const validation = validateNotificationTemplateResend(
      { recipient, payload: parsed.valid ? parsed.value : undefined },
      { channel }
    );
    const nextErrors = { ...validation.errors };

    if (!parsed.valid) nextErrors.payload = parsed.errors.payload;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setError(
        Object.values(nextErrors)[0] || 'Check the resend details and try again.'
      );
      return;
    }

    setErrors({});
    setError('');
    setQueued(null);
    setPending(true);

    try {
      const payload = await adminRequest(
        `/api/admin/notification-templates/${encodeURIComponent(
          templateId
        )}/resend`,
        { method: 'POST', body: validation.value }
      );

      if (
        !payload?.notification ||
        typeof payload.notification !== 'object' ||
        Array.isArray(payload.notification)
      ) {
        throw new Error(
          'The API returned an unexpected notification resend response.'
        );
      }

      setQueued(normalizeQueuedNotification(payload.notification));
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      if (
        requestError?.errors &&
        typeof requestError.errors === 'object' &&
        !Array.isArray(requestError.errors)
      ) {
        setErrors(requestError.errors);
      }

      setError(
        notificationTemplateErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not resend that notification template. Please try again.'
        )
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="notification-template-resend-heading"
    >
      <div>
        <p className="admin-eyebrow">One-off resend</p>
        <h2
          id="notification-template-resend-heading"
          className="mt-1 text-lg font-semibold"
        >
          Send this published template to one recipient
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          Only published templates can send. This queues a notification through
          the outbox and does not change the template version.
        </p>
      </div>

      {queued ? (
        <InlineMessage tone="success" className="mt-4">
          <p>
            Notification queued
            {queued.recipient ? ` for ${queued.recipient}` : ''}.
          </p>
          {queued.id ? (
            <p className="mt-1">
              Notification ID:{' '}
              <Link
                href={`/communications/notifications/${encodeURIComponent(
                  queued.id
                )}`}
                className="break-all font-mono text-[12px] font-medium text-ink underline underline-offset-4"
              >
                {queued.id}
              </Link>
            </p>
          ) : (
            <p className="mt-1">The API did not return a notification id.</p>
          )}
        </InlineMessage>
      ) : null}

      <form onSubmit={onSubmit} className="mt-4 max-w-[880px]" noValidate>
        {error ? (
          <InlineMessage tone="error" className="mb-4">
            {error}
          </InlineMessage>
        ) : null}

        <div className="grid gap-5">
          <FormField
            id="notification-template-resend-recipient"
            label="Recipient"
            error={errors.recipient}
            required
            hint={
              channel === 'email'
                ? 'Enter a valid email address. This is used for the delivery, not saved on the template.'
                : 'Enter a phone number in international format. This is used for the delivery, not saved on the template.'
            }
          >
            {({ id, describedBy, invalid, required }) => (
              <input
                id={id}
                name="recipient"
                type={channel === 'email' ? 'email' : 'text'}
                autoComplete="off"
                required={required}
                value={recipient}
                onChange={(event) => updateRecipient(event.target.value)}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <FormField
            id="notification-template-resend-payload"
            label="Payload JSON"
            error={errors.payload}
            hint="A JSON object used to fill the template's {{variable}} placeholders. Leave blank to send an empty object."
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                name="resend-payload"
                rows={4}
                value={payloadText}
                onChange={(event) => updatePayload(event.target.value)}
                className="admin-field font-mono text-[13px]"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>
        </div>

        <div className="mt-4">
          <Button type="submit" loading={pending}>
            Resend notification
          </Button>
        </div>
      </form>
    </section>
  );
}
